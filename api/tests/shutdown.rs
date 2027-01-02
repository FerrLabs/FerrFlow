#![cfg(unix)]

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::process::{Child, Command, ExitStatus, Stdio};
use std::sync::mpsc;
use std::thread;
use std::time::{Duration, Instant};

const TIMEOUT: Duration = Duration::from_secs(20);

struct Server {
    child: Child,
    addr: SocketAddr,
}

impl Server {
    fn start() -> Self {
        let mut child = Command::new(env!("CARGO_BIN_EXE_ferrflow-api"))
            .env_clear()
            .env("PORT", "0")
            .stdout(Stdio::piped())
            .spawn()
            .expect("spawning the API");
        let stdout = child.stdout.take().expect("piped stdout");
        let mut server = Self {
            child,
            addr: SocketAddr::from(([127, 0, 0, 1], 0)),
        };

        let (ports, port) = mpsc::channel();
        thread::spawn(move || {
            for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                let log: serde_json::Value = serde_json::from_str(&line).unwrap_or_default();
                if let Some(bind) = log["fields"]["bind"].as_str() {
                    let addr: SocketAddr = bind.parse().expect("bound address");
                    let _ = ports.send(addr.port());
                }
            }
        });
        server
            .addr
            .set_port(port.recv_timeout(TIMEOUT).expect("API never listened"));
        server
    }

    fn signal(&self, signal: &str) {
        let status = Command::new("kill")
            .args(["-s", signal, &self.child.id().to_string()])
            .status()
            .expect("running kill");
        assert!(status.success(), "kill -s {signal} failed");
    }

    fn wait(&mut self) -> ExitStatus {
        eventually("API did not exit", || {
            self.child.try_wait().expect("waiting for the API")
        })
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn eventually<T>(failure: &str, mut probe: impl FnMut() -> Option<T>) -> T {
    let deadline = Instant::now() + TIMEOUT;
    loop {
        if let Some(value) = probe() {
            return value;
        }
        assert!(Instant::now() < deadline, "{failure}");
        thread::sleep(Duration::from_millis(10));
    }
}

fn exits_successfully_on(signal: &str) {
    let mut server = Server::start();
    server.signal(signal);
    let status = server.wait();
    assert!(status.success(), "SIG{signal}: {status}");
}

#[test]
fn sigterm_exits_successfully() {
    exits_successfully_on("TERM");
}

#[test]
fn sigint_exits_successfully() {
    exits_successfully_on("INT");
}

#[test]
fn sigterm_drains_the_request_in_flight() {
    let mut server = Server::start();
    let body = r#"{"config":"{}","format":"json"}"#;

    let mut stream = TcpStream::connect(server.addr).expect("connecting");
    stream
        .set_read_timeout(Some(TIMEOUT))
        .expect("read timeout");
    write!(
        stream,
        "POST /ferrflow/validate HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: {}\r\nExpect: 100-continue\r\nConnection: close\r\n\r\n",
        body.len()
    )
    .expect("sending headers");

    let mut interim = [0; 25];
    stream.read_exact(&mut interim).expect("interim response");
    assert_eq!(&interim, b"HTTP/1.1 100 Continue\r\n\r\n");

    server.signal("TERM");
    eventually("API kept accepting connections", || {
        TcpStream::connect(server.addr).is_err().then_some(())
    });

    stream.write_all(body.as_bytes()).expect("sending body");
    let mut response = String::new();
    stream
        .read_to_string(&mut response)
        .expect("reading response");
    assert!(response.starts_with("HTTP/1.1 200 OK\r\n"), "{response}");

    let status = server.wait();
    assert!(status.success(), "{status}");
}
