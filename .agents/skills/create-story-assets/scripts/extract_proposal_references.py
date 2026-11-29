"""Copy original embedded proposal images and source metadata for visual reference."""

from __future__ import annotations

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile


NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}


def extract_references(proposal: Path, output_dir: Path) -> Path:
    source = proposal.resolve(strict=True)
    output_dir = output_dir.resolve()
    source_bytes = source.read_bytes()
    source_hash = hashlib.sha256(source_bytes).hexdigest()
    with ZipFile(BytesIO(source_bytes)) as archive:
        entries = sorted(
            entry for entry in archive.namelist()
            if entry.startswith("word/media/") and not entry.endswith("/")
        )
        if not entries:
            raise ValueError("The proposal contains no embedded media to inspect.")
        names = [Path(entry).name for entry in entries]
        if len(names) != len(set(names)):
            raise ValueError("Embedded media filenames collide; cannot flatten safely.")

        relationships = {
            item.attrib["Id"]: item.attrib["Target"]
            for item in ET.fromstring(archive.read("word/_rels/document.xml.rels"))
        }
        document = ET.fromstring(archive.read("word/document.xml"))
        occurrences: dict[str, list[dict]] = {}
        nearby_text: list[str] = []
        for paragraph in document.findall(".//w:body//w:p", NS):
            text = "".join(node.text or "" for node in paragraph.findall(".//w:t", NS))
            if text.strip():
                nearby_text = (nearby_text + [text])[-3:]
            for image in paragraph.findall(".//a:blip", NS):
                relationship_id = image.attrib.get("{" + NS["r"] + "}embed")
                relationship_target = relationships.get(relationship_id, "")
                if relationship_target.startswith("media/"):
                    entry = "word/" + relationship_target
                    occurrences.setdefault(entry, []).append({
                        "relationship_id": relationship_id,
                        "nearby_text": list(nearby_text),
                    })

        media = [(entry, archive.read(entry)) for entry in entries]
        for entry, data in media:
            destination = output_dir / Path(entry).name
            if destination.exists() and destination.read_bytes() != data:
                raise FileExistsError(
                    f"Refusing to replace different reference bytes at {destination}. "
                    "Choose another --output-dir."
                )

        output_dir.mkdir(parents=True, exist_ok=True)
        records = []
        for entry, data in media:
            destination = output_dir / Path(entry).name
            destination.write_bytes(data)
            records.append({
                "archive_entry": entry,
                "extracted_file": destination.name,
                "bytes": len(data),
                "sha256": hashlib.sha256(data).hexdigest(),
                "document_occurrences": occurrences.get(entry, []),
            })

    manifest = output_dir / "manifest.json"
    manifest.write_text(json.dumps({
        "source_document": str(source),
        "source_sha256": source_hash,
        "references": records,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--proposal", type=Path,
                        default=Path("Bedtime_Story_UX_Proposal (1).docx"))
    parser.add_argument("--output-dir", type=Path,
                        default=Path(".artifacts/proposal-style-references"))
    args = parser.parse_args()
    manifest = extract_references(args.proposal, args.output_dir)
    print(f"Extracted original proposal references: {manifest}")


if __name__ == "__main__":
    main()
