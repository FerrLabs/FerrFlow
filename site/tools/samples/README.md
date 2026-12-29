# Homepage samples

The terminal output on the homepage is real FerrFlow output, pasted into
`src/app/home/home.content.ts`. `release-sample.sh` rebuilds the invented monorepo it comes from
(`engine`, `gateway`, `console`) and prints each command with its output:

```bash
tools/samples/release-sample.sh <empty repository directory> <empty remote directory>
```

It needs `git` and a released `ferrflow` on `PATH`. It releases to a bare repository on disk, so
nothing leaves the machine.

FerrFlow prints changelog paths in full, and the page shows them under `/repo`, the directory the
Docker image works in. To get the same lines, run the script with the repository directory mounted
there, for instance with bubblewrap:

```bash
bwrap --ro-bind /usr /usr --ro-bind /bin /bin --ro-bind /lib /lib --ro-bind /lib64 /lib64 \
  --proc /proc --dev /dev --tmpfs /tmp --unshare-net \
  --bind <empty repository directory> /repo --bind <empty remote directory> /remote \
  --bind <empty directory> /home/sample --setenv HOME /home/sample \
  --ro-bind <directory holding ferrflow> /opt/ferrflow --setenv PATH /opt/ferrflow:/usr/bin:/bin \
  --ro-bind tools/samples /samples --chdir /repo \
  sh /samples/release-sample.sh /repo /remote
```

Commit hashes change on every run. Refresh the samples when the CLI changes what it prints, and keep
every name in them invented.
