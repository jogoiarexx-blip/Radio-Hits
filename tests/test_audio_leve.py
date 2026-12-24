#!/usr/bin/env python3
"""Confere a correspondencia entre originais e edicoes leves."""
from pathlib import Path
from urllib.parse import unquote
import json
root=Path(__file__).resolve().parents[1]
data=json.loads((root/"catalogo.json").read_text(encoding="utf-8"))
songs=[x for x in data["tracks"] if not x.get("isJingle")]
names=set()
for song in songs:
    source=unquote(song["src"]).removeprefix("./")
    light=unquote(song["lowSrc"]).removeprefix("./")
    assert source.startswith("musicas/") or source.startswith("../playlist-radio-hits/sertanejo/"),source
    assert light == source, f"Copia economica inesperada: {light}"
    assert source not in names, source
    names.add(source)
print(f"VARIANTES LEVES OK: {len(songs)} fontes diferentes, URLs sem colisoes.")


