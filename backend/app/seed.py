"""Seeds the reference data shared with the frontend simulation."""

from sqlalchemy.orm import Session

from .models import Achievement, Challenge, Mission, SimulatedNetwork

MISSIONS = [
    {
        "id": "m1",
        "order_index": 1,
        "title": "The Forgotten Server",
        "codename": "COLD BOOT",
        "difficulty": "Beginner",
        "brief": "Map the fictional perimeter, find the legacy database and recover its cipher.",
        "xp_reward": 150,
        "objectives": [
            "scan:10.0.4.0/24",
            "inspect:db-01",
            "puzzle:m1-password",
            "connect:db-01",
            "report:m1",
        ],
    },
    {
        "id": "m2",
        "order_index": 2,
        "title": "The Encrypted Archive",
        "codename": "SEALED ROOM",
        "difficulty": "Beginner",
        "brief": "Decode the base64 key envelope and unseal the archive in /var/vault.",
        "xp_reward": 180,
        "objectives": [
            "read:/var/vault/README.md",
            "analyze:/var/vault/archive.enc",
            "puzzle:m2-key",
            "decrypt:/var/vault/archive.enc",
            "report:m2",
        ],
    },
    {
        "id": "m3",
        "order_index": 3,
        "title": "Operation Ghost Signal",
        "codename": "DEAD AIR",
        "difficulty": "Intermediate",
        "brief": "Separate the ghost beacon from sensor noise and trace the external relay.",
        "xp_reward": 220,
        "objectives": [
            "scan:10.0.9.0/24",
            "logs:net",
            "analyze:beacon",
            "trace:172.31.9.13",
            "inspect:ghost-relay",
            "report:m3",
        ],
    },
    {
        "id": "m4",
        "order_index": 4,
        "title": "Digital Forensics",
        "codename": "COLD TRAIL",
        "difficulty": "Advanced",
        "brief": "Reconstruct a generated incident and identify the source and persistence step.",
        "xp_reward": 280,
        "objectives": ["logs:auth", "forensics:case-solved", "forensics:timeline", "report:m4"],
    },
    {
        "id": "m5",
        "order_index": 5,
        "title": "The Final Protocol",
        "codename": "GHOST PROTOCOL",
        "difficulty": "Expert",
        "brief": "Bring recon, crypto, signal analysis and forensics to the mirror core.",
        "xp_reward": 500,
        "objectives": [
            "mission:m1:complete",
            "mission:m2:complete",
            "mission:m3:complete",
            "mission:m4:complete",
            "scan:10.0.0.0/24",
            "inspect:core-01",
            "puzzle:m5-passphrase",
            "decrypt:/ghost/final.vault",
            "report:m5",
        ],
    },
]

ACHIEVEMENTS = [
    ("first-contact", "First Contact", "Run your first simulated command.", 25, False),
    ("cartographer", "Cartographer", "Scan a fictional subnet.", 40, False),
    ("cipher-initiate", "Cipher Initiate", "Solve a cipher-lab puzzle.", 50, False),
    ("decoder", "Decoder Ring", "Solve five puzzles.", 120, False),
    ("archivist", "Archivist", "Decrypt the sealed archive.", 80, False),
    ("ghost-in-the-wire", "Ghost in the Wire", "Trace the external relay.", 90, False),
    ("forensic-eye", "Forensic Eye", "Solve a generated incident.", 120, False),
    ("protocol-zero", "Protocol Zero", "Complete a mission.", 60, False),
    ("five-protocols", "Five Protocols", "Complete every mission.", 300, False),
    ("night-owl", "Night Owl", "Run fifty commands.", 100, False),
    ("hidden-file", "Some Things Are Meant To Be Found", "Read the hidden ghost key.", 75, True),
    ("ghost-protocol", "Ghost Protocol", "Reach the apex rank.", 250, True),
]

CHALLENGES = [
    {
        "id": "api-caesar-1",
        "kind": "caesar",
        "difficulty": "Beginner",
        "prompt": "Decode this Caesar cipher with shift 3.",
        "payload": "Iuhqzdoo",
        "answer": "Firewall",
        "explanation": "Shift every letter back by three. Fixed substitution is trivially reversible.",
        "xp_reward": 30,
    },
    {
        "id": "api-base64-1",
        "kind": "base64",
        "difficulty": "Beginner",
        "prompt": "Decode this base64 payload.",
        "payload": "Z2hvc3QtcmVsYXk=",
        "answer": "ghost-relay",
        "explanation": "Base64 is an encoding. Anyone holding the string can decode it.",
        "xp_reward": 30,
    },
    {
        "id": "api-hash-1",
        "kind": "hash",
        "difficulty": "Intermediate",
        "prompt": "Which algorithm produces a 64-character hexadecimal digest? (MD5/SHA-1/SHA-256/SHA-512)",
        "payload": "9f2c71a413be00da5d44e10788b32219e0b8a1f6c3d4e5f60718293a4b5c6d7e",
        "answer": "SHA-256",
        "explanation": "64 hex characters is 256 bits, the SHA-256 signature.",
        "xp_reward": 40,
    },
]

NETWORKS = [
    {
        "name": "EDGE-PERIMETER",
        "cidr": "10.0.4.0/24",
        "description": "Forgotten company perimeter. All hosts fictional.",
        "topology": {
            "hosts": ["gw-01", "fw-01", "srv-01", "db-01", "ws-07", "ws-12"],
            "edges": [["gw-01", "fw-01"], ["fw-01", "srv-01"], ["fw-01", "db-01"]],
        },
    },
    {
        "name": "SENSOR-MESH",
        "cidr": "10.0.9.0/24",
        "description": "Sensor mesh with one relay that does not belong.",
        "topology": {
            "hosts": ["gw-09", "sensor-2", "c2-node", "ghost-relay"],
            "edges": [["gw-09", "sensor-2"], ["gw-09", "ghost-relay"], ["ghost-relay", "ext-13"]],
        },
    },
    {
        "name": "MIRROR-CORE",
        "cidr": "10.0.0.0/24",
        "description": "Restricted core, routed only after the ghost case closes.",
        "topology": {
            "hosts": ["core-gw", "core-db", "core-01"],
            "edges": [["core-gw", "core-db"], ["core-gw", "core-01"]],
        },
    },
]


def seed_database(db: Session) -> None:
    if db.get(Mission, "m1") is None:
        db.add_all([Mission(**mission) for mission in MISSIONS])

    if db.get(Achievement, "first-contact") is None:
        db.add_all(
            [
                Achievement(
                    id=achievement_id,
                    name=name,
                    description=description,
                    xp_reward=xp,
                    secret=secret,
                )
                for achievement_id, name, description, xp, secret in ACHIEVEMENTS
            ]
        )

    if db.get(Challenge, "api-caesar-1") is None:
        db.add_all([Challenge(**challenge) for challenge in CHALLENGES])

    existing_networks = {network.name for network in db.query(SimulatedNetwork).all()}
    for network in NETWORKS:
        if network["name"] not in existing_networks:
            db.add(SimulatedNetwork(**network))

    db.commit()
