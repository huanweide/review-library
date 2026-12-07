from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


def _clear(monkeypatch):
    for name in (
        "KAOBUDDY_AI_BASE_URL", "KAOBUDDY_AI_MODEL", "KAOBUDDY_AI_API_KEY",
        "DEEPSEEK_API_KEY", "DEEPSEEK_BASE_URL", "DEEPSEEK_MODEL",
        "SILICONFLOW_API_KEY", "SILICONFLOW_BASE_URL", "SILICONFLOW_MODEL",
    ):
        monkeypatch.delenv(name, raising=False)


def test_runtime_config_reports_readiness_without_secret(monkeypatch):
    _clear(monkeypatch)
    assert client.get("/api/runtime/config").json()["ai_ready"] is False
    monkeypatch.setenv("DEEPSEEK_API_KEY", "sk-system-test")
    body = client.get("/api/runtime/config").json()
    assert body["ai_ready"] is True
    assert "sk-system-test" not in str(body)


def test_local_server_config_falls_back_to_system_env(monkeypatch):
    from backend.app.ai_client import local_server_api_config

    _clear(monkeypatch)
    monkeypatch.setenv("DEEPSEEK_API_KEY", "sk-system-test")
    cfg = local_server_api_config()
    assert cfg.api_key == "sk-system-test"
    assert cfg.base_url == "https://api.deepseek.com"
    assert cfg.model == "deepseek-chat"

    monkeypatch.setenv("SILICONFLOW_API_KEY", "sk-flow-test")
    monkeypatch.delenv("DEEPSEEK_API_KEY", raising=False)
    flow_cfg = local_server_api_config()
    assert flow_cfg.api_key == "sk-flow-test"
    assert flow_cfg.base_url == "https://api.siliconflow.cn/v1"


def test_chat_without_auth_uses_server_environment(monkeypatch):
    _clear(monkeypatch)
    monkeypatch.setenv("DEEPSEEK_API_KEY", "sk-system-test")
    captured = {}

    async def fake_chat_completion(api_config, messages):
        captured["api_config"] = api_config
        return "本机环境变量响应"

    monkeypatch.setattr("backend.app.main.chat_completion", fake_chat_completion, raising=False)
    response = client.post("/api/ai/test", json={"messages": [{"role": "user", "content": "说一句话"}]})
    assert response.status_code == 200
    assert response.json()["content"] == "本机环境变量响应"
    assert captured["api_config"].api_key == "sk-system-test"
