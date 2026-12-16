"""Generate the runtime storyboard and HTML from the report.json source."""
import argparse
import json
from pathlib import Path
import subprocess
import sys


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--skill-dir", type=Path, required=True)
    args = parser.parse_args()
    directory = Path(__file__).resolve().parent
    report = json.loads((directory / "report.json").read_text(encoding="utf-8"))
    lines = ["# 실행 스토리보드", "", "report.json의 runtime-sequence 데이터에서 생성한다. 직접 수정하지 않는다.", "",
             "설명할 실행 순서이며 실제 호출 로그나 지연 측정이 아니다.", ""]
    for section in report["sections"]:
        for block in section["blocks"]:
            if block["type"] != "runtime-sequence":
                continue
            lines += ["## " + block["caption"], "", "시나리오: " + block["id"], "", block.get("lead", ""), ""]
            participants = {item["id"]: item["title"] for item in block["participants"]}
            for number, event in enumerate(block["events"], 1):
                lines += [f"### {number}. {event['title']}", "",
                          participants[event["from"]] + " → " + participants[event["to"]], "", event["description"], ""]
                for key, label in (("input", "입력"), ("output", "출력"), ("guard", "조건"),
                                   ("failure", "실패"), ("evidence", "근거"), ("status", "상태")):
                    lines.append(f"- {label}: {event.get(key, '별도 정의 없음')}")
                lines.append("")
    (directory / "runtime-storyboard.md").write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    subprocess.run([sys.executable, str(args.skill_dir / "scripts/render_report_html.py"),
                    "--report", str(directory / "report.json"), "--output", str(directory / "report.html")], check=True)


if __name__ == "__main__":
    main()
