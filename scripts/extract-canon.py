                                    """Preserve the supplied verbatim story texts as a single typed canon source."""
import json
from pathlib import Path

spec = Path("BUILD_SPEC.md").read_text(encoding="utf-8-sig")
section = spec.split("Key texts (use exactly)\n")[1].split("12. Milestones")[0]
labels = [
    "lantern_keeper email (Oct 3, 2025, 10:22 PM):",
    "Session notes — T (Nov 9), decrypted:",
    "Tess's voicemail (Feb 7, 2:52 AM):",
    "0388_notes.txt:",
    "READ_ME_LISTENER.txt:",
    "hi.mp4 transcript (Wren on her couch, Feb 3):",
    "callie_testimony.wav (key excerpt the game plays in full):",
    'Episode 9 "The Lantern" (Ending C/D):',
]
keys = [
    "lanternEmail",
    "sessionNotes",
    "voicemail",
    "priyaNotes",
    "readme",
    "hi",
    "testimony",
    "episode9",
]
texts = {}
for i, label in enumerate(labels):
    value = section.split(label + "\n")[1]
    value = value.split(labels[i + 1] + "\n")[0] if i + 1 < len(labels) else value.split("dossier.pdf")[0]
    texts[keys[i]] = value.strip()

dates = {
    "lanternNight": "2009-10-17T23:40:00",
    "vossDeath": "2010-03-12",
    "sobriety": "2024-01-19",
    "lanternEmail": "2025-10-03T22:22:00",
    "afterglowInstalled": "2025-10-03T22:31:00",
    "confession": "2025-11-09",
    "forgedReply": "2025-12-14T03:04:00",
    "mailRule": "2025-12-14T03:11:00",
    "devanJunk": "2025-12-15",
    "medOrder": "2025-12-27T02:40:00",
    "medDelivery": "2025-12-29",
    "spywareDiscovered": "2026-01-30",
    "trailCreated": "2026-02-03",
    "draftCreated": "2026-02-04T16:15:00",
    "wrenLock": "2026-02-06T23:02:00",
    "textTess": "2026-02-07T00:51:00",
    "doorbell": "2026-02-07T01:09:00",
    "unlock": "2026-02-07T01:12:00",
    "lights": "2026-02-07T01:13:00",
    "heartZero": "2026-02-07T01:30:00",
    "manualLock": "2026-02-07T01:41:00",
    "deletion": "2026-02-07T01:47:00",
    "tessArrival": "2026-02-07T02:14:00",
    "tessDeparture": "2026-02-07T02:31:00",
    "voicemail": "2026-02-07T02:52:00",
    "discovery": "2026-02-08T10:05:00",
    "ruling": "2026-02-20",
    "emailScheduled": "2026-02-10T09:00:00",
    "present": "2026-03-23T09:00:00",
    "scratchDeleted": "2026-03-15",
}
episodes = [
    {"title": t, "date": d}
    for t, d in zip(
        [
            "Lights on the Water",
            "After the Festival",
            "Nobody Saw Anything",
            "The Drifter",
            "Eli",
            "Rumors",
            "Northbound",
            "The Other Body",
            "The Lantern",
        ],
        [
            "2025-09-09",
            "2025-09-23",
            "2025-10-07",
            "2025-10-21",
            "2025-11-04",
            "2025-11-18",
            "2025-12-02",
            "2025-12-16",
            "2026-02-10",
        ],
    )
]
canon = {
    "device": "WREN-MBP",
    "executor": "EXEC-0419",
    "previousExecutor": "EXEC-0388",
    "endpoint": "sync.afterglow-cdn.net:443",
    "soberDays": 749,
    "gps": "44.38812, -68.20417",
    "ip": "66.212.14.87",
    "owenEmail": "owen.brandt@hancockso.me.gov",
    "passwords": {"lockbox": "01192024", "session": "WharfRow2009", "tidepool": "REYES17LANTERN749"},
    "dates": dates,
    "episodes": episodes,
    "texts": texts,
    "names": {
        "wren": "Wren Castellano",
        "marcus": "Marcus Hale",
        "dunleavy": "Marcus Dunleavy",
        "tess": "Tess Albright",
        "callie": "Callie Brandt",
        "devan": "Devan Roche",
        "owen": "Owen Brandt",
        "kessler": "Daniel Kessler",
        "diane": "Diane Castellano",
        "lena": "Dr. Lena Okafor",
        "priya": "Priya Nand",
        "reyes": "Tomás Reyes",
        "voss": "Eli Voss",
    },
}

Path("src/content").mkdir(parents=True, exist_ok=True)
Path("src/content/canon.ts").write_text(
    "export const canon = " + json.dumps(canon, ensure_ascii=False, indent=2) + " as const;\nexport type CanonEvent=keyof typeof canon.dates;\n",
    encoding="utf8",
)
