"""Pack trained adapters for a release and record their checksums in mirror/weights.json.

    python3 scripts/pack_weights.py weights release     # weights/seed0 ... -> release/world-model-seed0.tar.gz ...
"""
import hashlib
import json
import os
import shutil
import sys
import tarfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from mirror.world import BASE  # noqa: E402


def anonymous(entry):
    entry.uid = entry.gid = 0
    entry.uname = entry.gname = ""
    return entry


def main(source, out, seeds=(0, 1, 2)):
    import torch
    from safetensors.torch import load_file, save_file
    sums = {}
    for seed in seeds:
        name = f"world-model-seed{seed}"
        folder = os.path.join(out, name)
        os.makedirs(folder, exist_ok=True)
        given = os.path.join(source, f"seed{seed}")
        tensors = load_file(os.path.join(given, "adapter_model.safetensors"))
        save_file({k: v.to(torch.float16) for k, v in tensors.items()},
                  os.path.join(folder, "adapter_model.safetensors"), metadata={"format": "pt"})
        with open(os.path.join(given, "adapter_config.json")) as f:
            config = json.load(f)
        with open(os.path.join(given, "train_log.json")) as f:
            log = json.load(f)
        config["base_model_name_or_path"] = log["args"]["base"] = BASE  # not the path on the training machine
        log["args"].pop("out", None)
        for file, content in (("adapter_config.json", config), ("train_log.json", log)):
            with open(os.path.join(folder, file), "w") as f:
                json.dump(content, f, indent=1)
        shutil.copy(os.path.join(ROOT, "MODEL_CARD.md"), os.path.join(folder, "README.md"))
        shutil.copy(os.path.join(ROOT, "LICENSE"), folder)
        packed = folder + ".tar.gz"
        with tarfile.open(packed, "w:gz") as tar:
            tar.add(folder, name, filter=anonymous)
        with open(packed, "rb") as f:
            sums[name] = hashlib.sha256(f.read()).hexdigest()
        print(packed, os.path.getsize(packed) >> 20, "MB")
    with open(os.path.join(ROOT, "mirror", "weights.json"), "w") as f:
        json.dump(sums, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
