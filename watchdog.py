"""天道书阁 8000 端口看门狗。

设计要点：
- 由 WMI / 启动文件夹拉起，父进程是系统进程或 explorer，不在 agent 会话进程树里，
  会话结束不会被连带回收。
- 每 CHECK_INTERVAL 秒探测 8000；不通则用 DETACHED_PROCESS 重启 uvicorn。
- msvcrt 文件锁做单实例，重复启动直接退出，避免多开抢端口。
- 只用标准库，不依赖 .venv 里的第三方包。
"""
import msvcrt
import socket
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

DIR = Path(__file__).resolve().parent
PYTHON = DIR / ".venv" / "Scripts" / "python.exe"
LOG = DIR / "watchdog.log"
PORT = 8000
CHECK_INTERVAL = 8
LOCK = DIR / ".watchdog.lock"

# Windows: DETACHED_PROCESS | CREATE_NO_WINDOW
DETACHED = 0x00000008 | 0x08000000


def log(msg: str) -> None:
    try:
        with LOG.open("a", encoding="utf-8") as f:
            f.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} {msg}\n")
    except OSError:
        pass


def port_open(port: int) -> bool:
    s = socket.socket()
    s.settimeout(0.6)
    try:
        s.connect(("127.0.0.1", port))
        return True
    except OSError:
        return False
    finally:
        s.close()


def start_server() -> int:
    if not PYTHON.exists():
        log(f"FAIL: venv python not found at {PYTHON}")
        return -1
    out = (DIR / "server.log").open("a", encoding="utf-8")
    err = (DIR / "server.err.log").open("a", encoding="utf-8")
    proc = subprocess.Popen(
        [str(PYTHON), "-m", "uvicorn", "backend.app.main:app",
         "--host", "127.0.0.1", "--port", str(PORT)],
        cwd=str(DIR), stdout=out, stderr=err, stdin=subprocess.DEVNULL,
        creationflags=DETACHED, close_fds=True,
    )
    log(f"started uvicorn pid={proc.pid}")
    return proc.pid


def main() -> None:
    # 单实例锁：进程退出时 OS 自动释放
    with LOCK.open("w") as lf:
        try:
            msvcrt.locking(lf.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            log("another watchdog already running, exit")
            return

        log(f"watchdog online pid={__import__('os').getpid()} port={PORT}")
        while True:
            try:
                if not port_open(PORT):
                    log(f"port {PORT} down, restarting")
                    start_server()
                    # 给启动留时间，避免下一次循环重复拉起
                    time.sleep(6)
                time.sleep(CHECK_INTERVAL)
            except Exception as e:  # noqa: BLE001 守护进程不能因单次异常退出
                log(f"watchdog error: {type(e).__name__}: {e}")
                time.sleep(CHECK_INTERVAL)


if __name__ == "__main__":
    main()
