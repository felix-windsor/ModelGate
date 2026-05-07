#[tokio::main]
async fn main() -> Result<(), model_gate::AppError> {
    model_gate::run(std::env::args().skip(1).collect()).await
}
