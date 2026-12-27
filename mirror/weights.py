"""Find the released world model weights, downloading them once from the GitHub release."""
import hashlib
import json
import os
import tarfile
import urllib.request

RELEASE = "https://github.com/innovation64/tomorrow-mirror/releases/download/v0.1.0/"
HERE = os.path.dirname(os.path.abspath(__file__))


def adapter(name="world-model-seed0"):
    """Path of an unpacked adapter. MIRROR_ADAPTER, when set, points at your own instead."""
    if os.environ.get("MIRROR_ADAPTER"):
        return os.environ["MIRROR_ADAPTER"]
    home = os.path.join(os.path.expanduser("~"), ".cache", "tomorrow-mirror")
    folder = os.path.join(home, name)
    if os.path.exists(os.path.join(folder, "adapter_config.json")):
        return folder
    with open(os.path.join(HERE, "weights.json")) as f:
        expected = json.load(f)[name]
    os.makedirs(home, exist_ok=True)
    packed = os.path.join(home, name + ".tar.gz")
    print(f"Downloading {name} ...")
    urllib.request.urlretrieve(RELEASE + name + ".tar.gz", packed)
    with open(packed, "rb") as f:
        if hashlib.sha256(f.read()).hexdigest() != expected:
            os.remove(packed)
            raise SystemExit("The downloaded weights are damaged. Run the command again.")
    with tarfile.open(packed) as tar:
        tar.extractall(home, filter="data")
    os.remove(packed)
    return folder
