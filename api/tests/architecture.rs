#[test]
fn architecture() {
    ferrlabs_archtest::ArchTest::api(env!("CARGO_MANIFEST_DIR")).assert();
}
