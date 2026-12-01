// Hit List Data Models & Default Sample Payload (CyQ Stage 3 Relevance Engine)
// Generated from Nessus VA Scan (10_server New_4906.nessus) + MITRE ATT&CK + ThreatFox + OTX

export interface CustomerScope {
  org: string;
  sector: string;
  countries_of_concern: string[];
  va_cves: string[];
  audit_techniques: string[];
  products: Array<{ vendor: string; product: string; version: string; cve: string }>;
}

export interface ActorCountry {
  n: string;
  cc: string;
}

export interface BlockSourceItem {
  name: string;
  type: string;
  attribution: string;
  relevance: string;
  actors: string[];
  actors_c?: ActorCountry[];
  sectors: string[];
  seen: string;
  summary: string;
  counts: { hash: number; domain: number; ip: number };
  hashes: string[];
  domains: string[];
  ips: string[];
}

export interface HitListItem {
  _idx?: number;
  kind: 'CVE' | 'Technique' | 'Threat actor' | 'Actor' | string;
  id: string;
  title?: string;
  rung: number;
  rungCode?: string;
  confidence?: 'Confirmed' | 'Probable' | 'Possible' | 'Unconfirmed' | 'High' | 'Medium' | 'Medium-Low' | 'Low' | 'Lowest' | string;
  matched_via?: string;
  reason?: string;
  block?: {
    hash?: number;
    domain?: number;
    ip?: number;
    samples?: { hash?: string[]; domain?: string[]; ip?: string[] };
  };
  remediate?: {
    root?: string;
    compensating?: string;
  };
  score?: number | string;
  cvss?: string | number;
  epss?: number | string;
  exploited?: boolean;
  ransom?: boolean;
  actors?: string[];
  techniques?: string[];
  block_sources?: BlockSourceItem[];
  ctx?: {
    groups?: string[];
    verticals?: string[];
    origins?: string[];
  };
  assets?: {
    count?: number;
    examples?: string;
    found?: string;
  };
}

export interface HitListPayload {
  customer: CustomerScope;
  sector_used: string;
  generated: string;
  items: HitListItem[];
  counts?: Record<string, number>;
}

export const DEFAULT_HITLIST_DATA: HitListPayload = {
  "customer": {
    "org": "Meridian Financial",
    "sector": "Government",
    "countries_of_concern": [
      "CN",
      "RU"
    ],
    "va_cves": [
      "CVE-2024-3400",
      "CVE-2022-26134",
      "CVE-2023-34362",
      "CVE-2023-46805",
      "CVE-2025-55132",
      "CVE-2026-76034"
    ],
    "audit_techniques": [
      "T1190",
      "T1005",
      "T1059",
      "T1082",
      "T1078"
    ],
    "products": [
      {
        "vendor": "Palo Alto Networks",
        "product": "PAN-OS",
        "version": "10.2.7",
        "cve": "CVE-2024-3400"
      },
      {
        "vendor": "Atlassian",
        "product": "Confluence",
        "version": "7.18.0",
        "cve": "CVE-2022-26134"
      },
      {
        "vendor": "Apache",
        "product": "Log4j",
        "version": "2.13.1",
        "cve": "CVE-2026-49844"
      },
      {
        "vendor": "Node.js",
        "product": "Node.js Runtime",
        "version": "20.18.0",
        "cve": "CVE-2025-55132"
      },
      {
        "vendor": "Microsoft",
        "product": "Windows Server 2022",
        "version": "Build 20348",
        "cve": "CVE-2022-0001"
      },
      {
        "vendor": "Progress",
        "product": "MOVEit Transfer",
        "version": "2023.0",
        "cve": "CVE-2023-34362"
      }
    ]
  },
  "sector_used": "government",
  "generated": "MongoDB Dynamic Pipeline (VA Scans + mitre_fetch_final_db + ThreatFox + OTX)",
  "items": [
    {
      "kind": "CVE",
      "id": "CVE-2025-55132",
      "title": "Node.js Permission Model Remote Code Execution Vulnerability",
      "rung": 1,
      "confidence": "Confirmed",
      "matched_via": "VA scan hit \u2229 actively exploited feeds (KEV/VulnCheck)",
      "reason": "VA scan confirmed vulnerability on 1 enterprise host(s); active malware arsenal mapped.",
      "exploited": true,
      "ransom": true,
      "assets": {
        "count": 1,
        "examples": "10.91.7.3",
        "found": "1 scanned hosts"
      },
      "remediate": {
        "root": "Upgrade to Node.js version 20.20.0 / 22.22.0 / 24.13.0 / 24.13.0 / 25.3.0 or later.",
        "compensating": "Block 314 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 175,
      "cvss": "10.0",
      "epss": 0.9999,
      "actors": [
        "Mirage Kitten",
        "UAT-11795"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "Kryptik",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2025-55132",
          "actors": [
            "Mirage Kitten",
            "UAT-11795"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2025-55132",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "ValleyRAT",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2025-55132",
          "actors": [
            "Mirage Kitten",
            "UAT-11795"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2025-55132",
          "counts": {
            "hash": 26,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "e86536389821f0a45ff24820a6f2f2fe",
            "00adf03b95e931937d391890133b770c0b51c730",
            "83cba23902bef1657ec8924f4428f9cb",
            "f08a43f566e84eb22984fbc81d2ef8ca94d732362ca6b2324edf9a95ea7e7f58",
            "e924dff49a97ca7fda08a895c07fc5b2eaf196cf",
            "6d31bf396743d01b6977455d8fbbeee899ac6f8d",
            "07096260da7d62c70fc17290a7aff587",
            "262076f79bae001a6be7471d10d022add128364ffa085f22dbf6f01b5f4d2bf9",
            "ff6d5560dacac3d8e304370e7a2b85b83ab2e9aa",
            "04c0bc2f1ea0e0fb5963812a0d27d6f6"
          ],
          "domains": [
            "vsdekd.club"
          ],
          "ips": [
            "134.122.155.220:80",
            "134.122.155.220:443",
            "115.190.205.255:66",
            "115.190.205.255:6688",
            "115.190.205.255:8888",
            "134.122.187.74:80",
            "134.122.187.74:8888",
            "134.122.187.74:6666"
          ]
        },
        {
          "name": "Cobalt Strike",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2025-55132",
          "actors": [
            "Mirage Kitten",
            "UAT-11795"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2025-55132",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 118
          },
          "hashes": [
            "210a5380007df4fa49140410938a39f2251d6548",
            "d24014049064389357dab970e72e6298",
            "f535cdbb32dd25fa7dfbcdbae96eafbd5740882e46355c78c895224de6f22e4e"
          ],
          "domains": [
            "webuser.n1u89dhs.xyz",
            "cs2.acsdomaindsadas.click",
            "http://43.225.47.57:443/submit.php",
            "http://43.225.47.57:443/ptj",
            "www.qkshhdjrbd.work",
            "dns.n1u89dhs.xyz"
          ],
          "ips": [
            "118.25.100.71:8551",
            "23.227.196.108:58443",
            "45.144.136.97:80",
            "114.132.180.69:3389",
            "111.228.5.127:5435",
            "38.76.190.209:8090",
            "209.200.246.80:26513",
            "209.200.246.80:4444",
            "102.134.34.85:8080",
            "222.80.159.10:8443"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2026-76034",
      "title": "Google Chrome / Microsoft Edge Security Bypass Vulnerability",
      "rung": 1,
      "confidence": "Confirmed",
      "matched_via": "VA scan hit \u2229 actively exploited feeds (KEV/VulnCheck)",
      "reason": "VA scan confirmed vulnerability on 15 enterprise host(s); active malware arsenal mapped.",
      "exploited": false,
      "ransom": true,
      "assets": {
        "count": 15,
        "examples": "10.81.29.18, 10.81.29.20, 10.81.9.11",
        "found": "15 scanned hosts"
      },
      "remediate": {
        "root": "Upgrade to Microsoft Edge version 151.0.4129.101 or later.",
        "compensating": "Block 358 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 175,
      "cvss": "9.6",
      "epss": 0.9999,
      "actors": [
        "Mirage Kitten",
        "UAT-11795"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "RedLine Stealer",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-76034",
          "actors": [
            "Mirage Kitten",
            "UAT-11795"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-76034",
          "counts": {
            "hash": 25,
            "domain": 44,
            "ip": 15
          },
          "hashes": [
            "8c82f607f14980a6962993f8800cdf35",
            "953b808caf22274577e975b21404fcd2b69fb3e8ad266f175b100612305d5575",
            "2217b5efd0ba9f67a74fe95ac7fff491816f0ddf"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "192.162.199.179:1912"
          ]
        },
        {
          "name": "LummaC2",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-76034",
          "actors": [
            "Mirage Kitten",
            "UAT-11795"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-76034",
          "counts": {
            "hash": 50,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Vidar",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-76034",
          "actors": [
            "Mirage Kitten",
            "UAT-11795"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-76034",
          "counts": {
            "hash": 124,
            "domain": 40,
            "ip": 15
          },
          "hashes": [
            "e2b6dbb5b5c44863df8e9e79a6c0d0c4d8fe7bfca346335fbfcd4dc6ca5f9010",
            "0ca617bad5b12677bce2c7bdd1206f808d74a77f555e2e60e40f90952e417c12",
            "f961f49033fc65a8223674614d50d1cfd9cc430159a7b5d85e9bcfb23668f1b9",
            "f270a80b90acb4302bb29b2f4c7436f6d7eedc4738ca63351f59f22bd59ce28d",
            "863866fa9ffff1dd6e4d7bba34f127c9847e444078203fd2490a16fa08e91b92",
            "2477cbaf09aff57e538eb9a98ded675e23ca53a0",
            "2aad0c2944754979c4ea0b0d0461efed",
            "5a24a5a7e387ec5de6d8fc95e5bf455efae511d0f981605b0b232c6f6260f5cb",
            "97d0345c41cd94e6c005ed7b03217bfcb351b5fe",
            "5e1e402e90339348be7a2a68b60f55e5"
          ],
          "domains": [
            "https://login.v-panel.asia/",
            "login.v-panel.asia",
            "http://91.92.242.236/files-129312398/files/file_c0d2eb6a8b73120b.exe",
            "https://104.253.74.209",
            "https://135.181.145.162",
            "https://telegram.me/goof0r",
            "https://account.v-panel.asia/",
            "account.v-panel.asia",
            "https://acc.v-panel.asia/",
            "acc.v-panel.asia"
          ],
          "ips": [
            "2.29.17.179:443",
            "178.104.112.188:443",
            "178.104.112.1:443",
            "157.180.91.189:443",
            "2.28.118.174:443",
            "178.104.123.110:443",
            "178.104.123.239:443",
            "178.104.118.80:443",
            "2.29.22.60:443",
            "2.29.23.78:443"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2026-49844",
      "title": "Apache Log4j JSON Serialization Remote Code Execution Vulnerability",
      "rung": 2,
      "confidence": "Confirmed",
      "matched_via": "VA scan hit \u2229 actively exploited feeds (KEV/VulnCheck)",
      "reason": "VA scan confirmed vulnerability on 5 enterprise host(s); active malware arsenal mapped.",
      "exploited": false,
      "ransom": true,
      "assets": {
        "count": 5,
        "examples": "10.91.19.92, 10.91.19.93, 10.91.28.30",
        "found": "5 scanned hosts"
      },
      "remediate": {
        "root": "Upgrade to Apache Log4j version 2.25.5 or 2.26.1 or later. For other branches, upgrade to a fixed version when available.",
        "compensating": "Block 343 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 160,
      "cvss": "5.9",
      "epss": 0.925,
      "actors": [
        "Lazarus Group",
        "Volt Typhoon"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "Mirai",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-49844",
          "actors": [
            "Lazarus Group",
            "Volt Typhoon"
          ],
          "actors_c": [
            {
              "n": "Lazarus Group",
              "cc": "KP"
            },
            {
              "n": "Volt Typhoon",
              "cc": "CN"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-49844",
          "counts": {
            "hash": 50,
            "domain": 44,
            "ip": 21
          },
          "hashes": [
            "7661b8408aa9677341bf46a27561c9f6d3967ad2e72ea5eab4b665f283f9b3fd",
            "d3326ec9bb37c8bcb65ffcf639d51ffdc0628804eb974b86bc9f14c1dd2a2c4d",
            "78e6be4b42f91994927633295f95f835596ba9224be5715202b1f88dd4e2b99a",
            "0781d164ad718340e5a359c13527d75f55c8d01150f514cb0a7c05cff35f766a",
            "ba88bf0e1c20996bffe3d64f2c18c696a34c9d21f28dd0d8d99ce820ae3ef32a",
            "9aa7682ee4081443247e63c7f48e0fc818a95cb70a12517a6e1d9fe8bd38aa1d",
            "a7f769752ef7b9cf61caa6b9e8ed72d1338c298bbcfa41fe76a54751d63b92cc",
            "cda83543753c272fe863864f34ac08d58683728775e23e012e95c6444330cb27",
            "2e4506802aedea2e6d53910dfb296323be6620ac08c4b799a879eace5923a7b6",
            "7967790ef8f975fbc7327d575e13f6ce497b7948c42264531bcd4fcaa47ba6a9"
          ],
          "domains": [
            "http://31.220.3.140/ri/la.bot.mips",
            "http://182.127.85.153:37253/Mozi.m",
            "nyxis.lol",
            "http://59.97.250.134:55222/Mozi.m",
            "http://2.26.124.67:889/agustin51"
          ],
          "ips": [
            "176.65.139.206:80",
            "37.16.74.19:80",
            "176.65.139.154:80",
            "150.40.127.145:3778",
            "94.154.43.38:80",
            "180.93.115.26:80",
            "94.154.43.107:1999",
            "94.154.43.88:4330",
            "94.154.43.88:44321"
          ]
        },
        {
          "name": "Kinsing",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-49844",
          "actors": [
            "Lazarus Group",
            "Volt Typhoon"
          ],
          "actors_c": [
            {
              "n": "Lazarus Group",
              "cc": "KP"
            },
            {
              "n": "Volt Typhoon",
              "cc": "CN"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-49844",
          "counts": {
            "hash": 40,
            "domain": 30,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Muhstik",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2026-49844",
          "actors": [
            "Lazarus Group",
            "Volt Typhoon"
          ],
          "actors_c": [
            {
              "n": "Lazarus Group",
              "cc": "KP"
            },
            {
              "n": "Volt Typhoon",
              "cc": "CN"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2026-49844",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Tsunami",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-49844",
          "actors": [
            "Lazarus Group",
            "Volt Typhoon"
          ],
          "actors_c": [
            {
              "n": "Lazarus Group",
              "cc": "KP"
            },
            {
              "n": "Volt Typhoon",
              "cc": "CN"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-49844",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "8d411d1ec4327e5a10b8ffddaacdac17a0a6acab43db81202119604b35c7317b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2024-3400",
      "title": "Palo Alto Networks PAN-OS GlobalProtect Command Injection Vulnerability",
      "rung": 2,
      "confidence": "Confirmed",
      "matched_via": "VA scan hit \u2229 actively exploited feeds (KEV/VulnCheck)",
      "reason": "VA scan confirmed vulnerability on 2 enterprise host(s); active malware arsenal mapped.",
      "exploited": true,
      "ransom": true,
      "assets": {
        "count": 2,
        "examples": "10.91.29.21, 10.91.7.14",
        "found": "2 scanned hosts"
      },
      "remediate": {
        "root": "Upgrade PAN-OS to 10.2.9-h1 or 11.0.4-h1",
        "compensating": "Block 311 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 160,
      "cvss": "9.8",
      "epss": 0.925,
      "actors": [
        "Mirage Kitten",
        "UAT-11795",
        "UTA0218 / State-Sponsored Threat Cluster"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "ArcBridge",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-3400",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "UTA0218 / State-Sponsored Threat Cluster"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "UTA0218 / State-Sponsored Threat Cluster",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-3400",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "BridgeHead",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-3400",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "UTA0218 / State-Sponsored Threat Cluster"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "UTA0218 / State-Sponsored Threat Cluster",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-3400",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "CastleStealer",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-3400",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "UTA0218 / State-Sponsored Threat Cluster"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "UTA0218 / State-Sponsored Threat Cluster",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-3400",
          "counts": {
            "hash": 40,
            "domain": 40,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "NightLedger",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-3400",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "UTA0218 / State-Sponsored Threat Cluster"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "UTA0218 / State-Sponsored Threat Cluster",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Energy",
            "Government",
            "Financial",
            "Defense"
          ],
          "seen": "2026-02-04",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-3400",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2022-26134",
      "title": "Atlassian Confluence Server and Data Center Remote Code Execution Vulnerability",
      "rung": 3,
      "confidence": "Probable",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 2 enterprise host(s); active malware arsenal mapped.",
      "exploited": true,
      "ransom": true,
      "assets": {
        "count": 2,
        "examples": "10.91.29.21, 10.91.7.14",
        "found": "2 scanned hosts"
      },
      "remediate": {
        "root": "Upgrade Confluence Server to version >= 7.18.1",
        "compensating": "Block 311 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 145,
      "cvss": "8.8",
      "epss": 0.785,
      "actors": [
        "Mirage Kitten",
        "UAT-11795",
        "G0001 Axiom",
        "G0004 Ke3chang",
        "G0007 APT28",
        "G0016 APT29",
        "G0027 Threat Group-3390",
        "G0034 Sandworm Team",
        "G0035 Dragonfly",
        "G0045 menuPass",
        "G0046 FIN7",
        "G0059 Magic Hound",
        "G0065 Leviathan",
        "G0069 MuddyWater",
        "G0087 APT39",
        "G0093 GALLIUM",
        "G0094 Kimsuky",
        "G0096 APT41",
        "G0098 BlackTech",
        "G0106 Rocke",
        "G0108 Blue Mockingbird",
        "G0115 GOLD SOUTHFIELD",
        "G0117 Fox Kitten",
        "G0123 Volatile Cedar",
        "G0125 HAFNIUM",
        "G0135 BackdoorDiplomacy",
        "G1003 Ember Bear",
        "G1006 Earth Lusca",
        "G1009 Moses Staff",
        "G1016 FIN13",
        "G1017 Volt Typhoon",
        "G1021 Cinnamon Tempest",
        "G1022 ToddyCat",
        "G1023 APT5",
        "G1030 Agrius",
        "G1032 INC Ransom",
        "G1035 Winter Vivern",
        "G1040 Play",
        "G1041 Sea Turtle",
        "G1043 BlackByte",
        "G1045 Salt Typhoon",
        "G1048 UNC3886",
        "G1051 Medusa Group",
        "G1053 Storm-0501",
        "G1054 MirrorFace",
        "G1055 VOID MANTICORE",
        "G1056 TeamPCP",
        "G1057 ShinyHunters"
      ],
      "techniques": [
        "T1190"
      ],
      "block_sources": [
        {
          "name": "ArcBridge",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2022-26134",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "G0001 Axiom"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2022-26134",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "BridgeHead",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2022-26134",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "G0001 Axiom"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2022-26134",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "CastleStealer",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2022-26134",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "G0001 Axiom"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2022-26134",
          "counts": {
            "hash": 40,
            "domain": 40,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Evooo1Bot",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2022-26134",
          "actors": [
            "Mirage Kitten",
            "UAT-11795",
            "G0001 Axiom"
          ],
          "actors_c": [
            {
              "n": "Mirage Kitten",
              "cc": "CN"
            },
            {
              "n": "UAT-11795",
              "cc": "RU"
            },
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2022-26134",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2023-34362",
      "title": "Progress MOVEit Transfer SQL Injection Vulnerability",
      "rung": 3,
      "confidence": "Probable",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 2 enterprise host(s); active malware arsenal mapped.",
      "exploited": true,
      "ransom": true,
      "assets": {
        "count": 2,
        "examples": "10.91.29.21, 10.91.7.14",
        "found": "2 scanned hosts"
      },
      "remediate": {
        "root": "Apply MOVEit Transfer May 2023 Security Patch",
        "compensating": "Block 311 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 145,
      "cvss": "8.8",
      "epss": 0.785,
      "actors": [
        "CL0P",
        "CL0P / FIN11 / TA505",
        "Cl0p",
        "Clop",
        "Mirage Kitten",
        "UAT-11795",
        "G0001 Axiom",
        "G0004 Ke3chang",
        "G0006 APT1",
        "G0007 APT28",
        "G0010 Turla",
        "G0016 APT29",
        "G0022 APT3",
        "G0027 Threat Group-3390",
        "G0032 Lazarus Group",
        "G0034 Sandworm Team",
        "G0035 Dragonfly",
        "G0037 FIN6",
        "G0038 Stealth Falcon",
        "G0040 Patchwork",
        "G0045 menuPass",
        "G0046 FIN7",
        "G0047 Gamaredon Group",
        "G0049 OilRig",
        "G0059 Magic Hound",
        "G0060 BRONZE BUTLER",
        "G0067 APT37",
        "G0070 Dark Caracal",
        "G0082 APT38",
        "G0087 APT39",
        "G0093 GALLIUM",
        "G0094 Kimsuky",
        "G0096 APT41",
        "G0100 Inception",
        "G0102 Wizard Spider",
        "G0117 Fox Kitten",
        "G0124 Windigo",
        "G0125 HAFNIUM",
        "G0138 Andariel",
        "G0143 Aquatic Panda",
        "G1003 Ember Bear",
        "G1004 LAPSUS$",
        "G1012 CURIUM",
        "G1014 LuminousMoth",
        "G1016 FIN13",
        "G1017 Volt Typhoon",
        "G1022 ToddyCat",
        "G1030 Agrius",
        "G1039 RedCurl",
        "G1054 MirrorFace",
        "G1055 VOID MANTICORE",
        "G1056 TeamPCP",
        "G0050 APT32",
        "G0053 FIN5",
        "G0073 APT19",
        "G0107 Whitefly",
        "G0129 Mustang Panda",
        "G1031 Saint Bear",
        "G1035 Winter Vivern",
        "G0012 Darkhotel",
        "G0018 admin@338",
        "G0026 APT18",
        "G0054 Sowbug",
        "G0061 FIN8",
        "G0069 MuddyWater",
        "G0081 Tropic Trooper",
        "G0106 Rocke",
        "G0108 Blue Mockingbird",
        "G0112 Windshift",
        "G0121 Sidewinder",
        "G0126 Higaisa",
        "G0128 ZIRCONIUM",
        "G0139 TeamTNT",
        "G1001 HEXANE",
        "G1008 SideCopy",
        "G1009 Moses Staff",
        "G1015 Scattered Spider",
        "G1018 TA2541",
        "G1020 Mustard Tempest",
        "G1026 Malteiro",
        "G1034 Daggerfly",
        "G1036 Moonstone Sleet",
        "G1040 Play",
        "G1043 BlackByte",
        "G1044 APT42",
        "G1051 Medusa Group",
        "G1052 Contagious Interview",
        "G1053 Storm-0501",
        "G1057 ShinyHunters",
        "G0021 Molerats",
        "G0044 Winnti Group",
        "G0064 APT33",
        "G0065 Leviathan",
        "G0066 Elderwood",
        "G0068 PLATINUM",
        "G0075 Rancor",
        "G0078 Gorgon Group",
        "G0080 Cobalt Group",
        "G0090 WIRTE",
        "G0091 Silence",
        "G0092 TA505",
        "G0099 APT-C-36",
        "G0114 Chimera",
        "G0119 Indrik Spider",
        "G0120 Evilnum",
        "G0123 Volatile Cedar",
        "G0127 TA551",
        "G0130 Ajax Security Team",
        "G0131 Tonto Team",
        "G0133 Nomadic Octopus",
        "G0135 BackdoorDiplomacy",
        "G0136 IndigoZebra",
        "G0140 LazyScripter",
        "G0142 Confucius",
        "G1002 BITTER",
        "G1013 Metador",
        "G1021 Cinnamon Tempest",
        "G1032 INC Ransom",
        "G1046 Storm-1811",
        "G1045 Salt Typhoon",
        "G0098 BlackTech",
        "G0115 GOLD SOUTHFIELD",
        "G1006 Earth Lusca",
        "G1023 APT5",
        "G1041 Sea Turtle",
        "G1048 UNC3886",
        "G1024 Akira"
      ],
      "techniques": [
        "T1005",
        "T1059",
        "T1082",
        "T1105",
        "T1136",
        "T1190",
        "T1531"
      ],
      "block_sources": [
        {
          "name": "ArcBridge",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-34362",
          "actors": [
            "CL0P",
            "CL0P / FIN11 / TA505",
            "Cl0p"
          ],
          "actors_c": [
            {
              "n": "CL0P",
              "cc": "RU"
            },
            {
              "n": "CL0P / FIN11 / TA505",
              "cc": "RU"
            },
            {
              "n": "Cl0p",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-34362",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "BridgeHead",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-34362",
          "actors": [
            "CL0P",
            "CL0P / FIN11 / TA505",
            "Cl0p"
          ],
          "actors_c": [
            {
              "n": "CL0P",
              "cc": "RU"
            },
            {
              "n": "CL0P / FIN11 / TA505",
              "cc": "RU"
            },
            {
              "n": "Cl0p",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-34362",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "CastleStealer",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-34362",
          "actors": [
            "CL0P",
            "CL0P / FIN11 / TA505",
            "Cl0p"
          ],
          "actors_c": [
            {
              "n": "CL0P",
              "cc": "RU"
            },
            {
              "n": "CL0P / FIN11 / TA505",
              "cc": "RU"
            },
            {
              "n": "Cl0p",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-34362",
          "counts": {
            "hash": 40,
            "domain": 40,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Cl0p",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-34362",
          "actors": [
            "CL0P",
            "CL0P / FIN11 / TA505",
            "Cl0p"
          ],
          "actors_c": [
            {
              "n": "CL0P",
              "cc": "RU"
            },
            {
              "n": "CL0P / FIN11 / TA505",
              "cc": "RU"
            },
            {
              "n": "Cl0p",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-34362",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2022-0001",
      "title": "Intel Branch History Injection (BHI) Speculative Execution Vulnerability",
      "rung": 4,
      "confidence": "Probable",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 10 enterprise host(s); active malware arsenal mapped.",
      "exploited": false,
      "ransom": false,
      "assets": {
        "count": 10,
        "examples": "10.81.29.18, 10.81.9.11, 10.91.15.13",
        "found": "10 scanned hosts"
      },
      "remediate": {
        "root": "Apply vendor recommended settings.",
        "compensating": "Block 216 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 130,
      "cvss": "6.5",
      "epss": 0.785,
      "actors": [
        "Sandworm Team",
        "APT29"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "GhostMiner",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2022-0001",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2022-0001",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 21
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "XMRig",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2022-0001",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2022-0001",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "https://tweakz-dream-launcher.lovable.app/__l5e/assets-v1/f9eec8e0-95ce-4178-b709-6136c6e6321b/V4MP-Tweakz-Launcher.exe",
            "http://111.235.143.155:8080/Video.scr",
            "http://103.8.164.18/Video.scr",
            "http://106.254.250.98:9104/docs/x.rar",
            "http://187.247.242.34/av.scr"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Mimikatz",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2022-0001",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2022-0001",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "fec27228340485485f6902f8759bbd62",
            "f9d53fdcc12d548e6c9bd395642f30d2b2c6a9a4204bc0948badf8a7c571c072",
            "07b35a3b431e653ddcf36cecd49793d538e2aa79"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2026-34477",
      "title": "Apache Log4j SSL Hostname Verification Bypass Vulnerability",
      "rung": 4,
      "confidence": "Probable",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 5 enterprise host(s); active malware arsenal mapped.",
      "exploited": false,
      "ransom": false,
      "assets": {
        "count": 5,
        "examples": "10.91.19.92, 10.91.19.93, 10.91.28.30",
        "found": "5 scanned hosts"
      },
      "remediate": {
        "root": "Upgrade to Apache Log4j version 2.25.4 or later.",
        "compensating": "Block 343 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 130,
      "cvss": "5.9",
      "epss": 0.785,
      "actors": [
        "Sandworm Team",
        "APT29"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "Mirai",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-34477",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-34477",
          "counts": {
            "hash": 50,
            "domain": 44,
            "ip": 21
          },
          "hashes": [
            "7661b8408aa9677341bf46a27561c9f6d3967ad2e72ea5eab4b665f283f9b3fd",
            "d3326ec9bb37c8bcb65ffcf639d51ffdc0628804eb974b86bc9f14c1dd2a2c4d",
            "78e6be4b42f91994927633295f95f835596ba9224be5715202b1f88dd4e2b99a",
            "0781d164ad718340e5a359c13527d75f55c8d01150f514cb0a7c05cff35f766a",
            "ba88bf0e1c20996bffe3d64f2c18c696a34c9d21f28dd0d8d99ce820ae3ef32a",
            "9aa7682ee4081443247e63c7f48e0fc818a95cb70a12517a6e1d9fe8bd38aa1d",
            "a7f769752ef7b9cf61caa6b9e8ed72d1338c298bbcfa41fe76a54751d63b92cc",
            "cda83543753c272fe863864f34ac08d58683728775e23e012e95c6444330cb27",
            "2e4506802aedea2e6d53910dfb296323be6620ac08c4b799a879eace5923a7b6",
            "7967790ef8f975fbc7327d575e13f6ce497b7948c42264531bcd4fcaa47ba6a9"
          ],
          "domains": [
            "http://31.220.3.140/ri/la.bot.mips",
            "http://182.127.85.153:37253/Mozi.m",
            "nyxis.lol",
            "http://59.97.250.134:55222/Mozi.m",
            "http://2.26.124.67:889/agustin51"
          ],
          "ips": [
            "176.65.139.206:80",
            "37.16.74.19:80",
            "176.65.139.154:80",
            "150.40.127.145:3778",
            "94.154.43.38:80",
            "180.93.115.26:80",
            "94.154.43.107:1999",
            "94.154.43.88:4330",
            "94.154.43.88:44321"
          ]
        },
        {
          "name": "Kinsing",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-34477",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-34477",
          "counts": {
            "hash": 40,
            "domain": 30,
            "ip": 18
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Muhstik",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2026-34477",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2026-34477",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Tsunami",
          "type": "malware",
          "attribution": "ThreatFox",
          "relevance": "exploits CVE-2026-34477",
          "actors": [
            "Sandworm Team",
            "APT29"
          ],
          "actors_c": [
            {
              "n": "Sandworm Team",
              "cc": "RU"
            },
            {
              "n": "APT29",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2026-34477",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "8d411d1ec4327e5a10b8ffddaacdac17a0a6acab43db81202119604b35c7317b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2023-46805",
      "title": "Ivanti Connect Secure and Policy Secure Authentication Bypass Vulnerability",
      "rung": 5,
      "confidence": "Possible",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 1 enterprise host(s); active malware arsenal mapped.",
      "exploited": true,
      "ransom": true,
      "assets": {
        "count": 1,
        "examples": "10.91.29.21, 10.91.7.14",
        "found": "1 scanned hosts"
      },
      "remediate": {
        "root": "Apply vendor security update",
        "compensating": "Block 280 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 115,
      "cvss": "7.5",
      "epss": 0.785,
      "actors": [
        "G0001 Axiom",
        "G0004 Ke3chang",
        "G0007 APT28",
        "G0008 Carbanak",
        "G0011 PittyTiger",
        "G0016 APT29",
        "G0026 APT18",
        "G0027 Threat Group-3390",
        "G0032 Lazarus Group",
        "G0034 Sandworm Team",
        "G0035 Dragonfly",
        "G0037 FIN6",
        "G0039 Suckfly",
        "G0045 menuPass",
        "G0046 FIN7",
        "G0049 OilRig",
        "G0051 FIN10",
        "G0053 FIN5",
        "G0061 FIN8",
        "G0064 APT33",
        "G0065 Leviathan",
        "G0085 FIN4",
        "G0087 APT39",
        "G0091 Silence",
        "G0093 GALLIUM",
        "G0096 APT41",
        "G0102 Wizard Spider",
        "G0114 Chimera",
        "G0117 Fox Kitten",
        "G0119 Indrik Spider",
        "G0122 Silent Librarian",
        "G1004 LAPSUS$",
        "G1005 POLONIUM",
        "G1015 Scattered Spider",
        "G1017 Volt Typhoon",
        "G1021 Cinnamon Tempest",
        "G1024 Akira",
        "G1032 INC Ransom",
        "G1033 Star Blizzard",
        "G1040 Play",
        "G1041 Sea Turtle",
        "G1043 BlackByte",
        "G1048 UNC3886",
        "G1051 Medusa Group",
        "G1055 VOID MANTICORE",
        "G1056 TeamPCP",
        "G1057 ShinyHunters",
        "G0059 Magic Hound",
        "G0069 MuddyWater",
        "G0094 Kimsuky",
        "G0098 BlackTech",
        "G0106 Rocke",
        "G0108 Blue Mockingbird",
        "G0115 GOLD SOUTHFIELD",
        "G0123 Volatile Cedar",
        "G0125 HAFNIUM",
        "G0135 BackdoorDiplomacy",
        "G1003 Ember Bear",
        "G1006 Earth Lusca",
        "G1009 Moses Staff",
        "G1016 FIN13",
        "G1022 ToddyCat",
        "G1023 APT5",
        "G1030 Agrius",
        "G1035 Winter Vivern",
        "G1045 Salt Typhoon",
        "G1053 Storm-0501",
        "G1054 MirrorFace",
        "G0009 Deep Panda",
        "G0050 APT32",
        "G0081 Tropic Trooper",
        "G0082 APT38",
        "G0129 Mustang Panda",
        "G0131 Tonto Team",
        "G1012 CURIUM",
        "G0038 Stealth Falcon",
        "G0077 Leafminer",
        "G0120 Evilnum",
        "G1001 HEXANE",
        "G1026 Malteiro"
      ],
      "techniques": [
        "T1078",
        "T1190",
        "T1505.003",
        "T1555"
      ],
      "block_sources": [
        {
          "name": "AADInternals",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-46805",
          "actors": [
            "G0001 Axiom",
            "G0004 Ke3chang",
            "G0007 APT28"
          ],
          "actors_c": [
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0007 APT28",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-46805",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "ADVSTORESHELL",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-46805",
          "actors": [
            "G0001 Axiom",
            "G0004 Ke3chang",
            "G0007 APT28"
          ],
          "actors_c": [
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0007 APT28",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-46805",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "ASPXSpy",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-46805",
          "actors": [
            "G0001 Axiom",
            "G0004 Ke3chang",
            "G0007 APT28"
          ],
          "actors_c": [
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0007 APT28",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-46805",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "AcidPour",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2023-46805",
          "actors": [
            "G0001 Axiom",
            "G0004 Ke3chang",
            "G0007 APT28"
          ],
          "actors_c": [
            {
              "n": "G0001 Axiom",
              "cc": "RU"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0007 APT28",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2023-46805",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2025-34085",
      "title": "Fortinet FortiClient VPN Session Hijacking Vulnerability",
      "rung": 6,
      "confidence": "Unconfirmed",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 1 enterprise host(s); active malware arsenal mapped.",
      "exploited": false,
      "ransom": false,
      "assets": {
        "count": 1,
        "examples": "10.91.29.21, 10.91.7.14",
        "found": "1 scanned hosts"
      },
      "remediate": {
        "root": "Apply vendor security update",
        "compensating": "Block 444 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 100,
      "cvss": "7.5",
      "epss": 0.785,
      "actors": [
        "WP-SHELLSTORM"
      ],
      "techniques": [
        "T1190",
        "T1005",
        "T1059"
      ],
      "block_sources": [
        {
          "name": "BestShell",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2025-34085",
          "actors": [
            "WP-SHELLSTORM"
          ],
          "actors_c": [
            {
              "n": "WP-SHELLSTORM",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2025-34085",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "Godzilla",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2025-34085",
          "actors": [
            "WP-SHELLSTORM"
          ],
          "actors_c": [
            {
              "n": "WP-SHELLSTORM",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2025-34085",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "SNOWLIGHT",
          "type": "malware",
          "attribution": "OTX, ThreatFox",
          "relevance": "exploits CVE-2025-34085",
          "actors": [
            "WP-SHELLSTORM"
          ],
          "actors_c": [
            {
              "n": "WP-SHELLSTORM",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX, ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2025-34085",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "http://139.162.80.182/?h=139.162.80.182&p=80&t=tcp&a=l32&stage=true",
            "http://134.122.177.37:8084/?h=134.122.177.37&p=8084&t=tcp&a=l32&stage=true",
            "http://139.162.80.182/?h=139.162.80.182&p=80&t=tcp&a=l64&stage=true",
            "http://103.30.76.206:443/?h=103.30.76.206&p=443&t=tcp&a=l32&stage=true",
            "http://103.30.76.214:8779/?h=103.30.76.214&p=8779&t=ws&a=l64&stage=true",
            "http://103.30.76.214:8779/?h=103.30.76.214&p=8779&t=tcp&a=l64&stage=true",
            "http://103.30.76.206:443/?h=103.30.76.206&p=443&t=tcp&a=l64&stage=true"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "VShell",
          "type": "malware",
          "attribution": "OTX, ThreatFox",
          "relevance": "exploits CVE-2025-34085",
          "actors": [
            "WP-SHELLSTORM"
          ],
          "actors_c": [
            {
              "n": "WP-SHELLSTORM",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX, ThreatFox-tracked malware; actively targets enterprise assets exploiting CVE-2025-34085",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 179
          },
          "hashes": [
            "7085ab2e2e21bf54635088d37a25f05bf6a8e338c8917b3ed00923ee447a915c",
            "b0f048d712bec3be0aea8d6e2e5d54ec8d0d5350e3f389a2b4ac477b79c819e5",
            "63a406d6fb2be2206a48d451ecd67e3ef9199dec0e0cff60583e713fd4401df5",
            "7627323dc2af3b1edcb2081f3b91570b61008b539d038a45085342227933026a",
            "1f2160b814d7cb02c38b535077ff03202ed67144e37211dbf027e38fb1959257",
            "d74ee8bb9337b8dd250ce28e0e8607680f83719a28906f6410aa4a6addbd720c",
            "c887d8e750abfa0312f20cc0f54314e36352ab9ac0cbbdcd108a9c63fda4bd0d",
            "0d1aab5e2557315556d1a50f58f538e8bc0911e9f0dcbd8c33e9b20841caa369",
            "462c2491e7a7e919848d6dc58eb9a0b429dcb28b",
            "a8600fe6786c4a1a45c1f875555efb13"
          ],
          "domains": [
            "http://23.225.71.207:8084/?h=23.225.71.207&p=8084&t=tcp&a=w64&stage=true",
            "http://23.225.71.207:8084/?h=23.225.71.207&p=8084&t=tcp&a=w32&stage=true",
            "http://23.225.71.207:8084/?h=23.225.71.207&p=8084&t=ws&a=w32&stage=true",
            "http://142.4.58.48:1224/?h=142.4.58.48&p=1224&t=tcp&a=w32&stage=true",
            "http://139.95.24.51:8081/?h=139.95.24.51&p=8081&t=ws&a=w64&stage=true"
          ],
          "ips": [
            "154.91.61.111:8074",
            "154.91.61.103:8074",
            "154.91.61.113:8074",
            "154.91.61.116:8074",
            "154.91.61.115:8074",
            "154.91.62.114:8074",
            "154.91.62.110:8074",
            "154.91.62.112:8074",
            "154.91.59.125:8074",
            "154.91.62.124:8074"
          ]
        }
      ]
    },
    {
      "kind": "CVE",
      "id": "CVE-2024-21887",
      "title": "Ivanti Connect Secure and Policy Secure Command Injection Vulnerability",
      "rung": 7,
      "confidence": "Unconfirmed",
      "matched_via": "VA scan hit \u2229 MITRE technique mapping",
      "reason": "VA scan confirmed vulnerability on 1 enterprise host(s); active malware arsenal mapped.",
      "exploited": true,
      "ransom": true,
      "assets": {
        "count": 1,
        "examples": "10.91.29.21, 10.91.7.14",
        "found": "1 scanned hosts"
      },
      "remediate": {
        "root": "Apply vendor security update",
        "compensating": "Block 280 IOCs across perimeter NGFW & host EDR agents"
      },
      "score": 85,
      "cvss": "7.5",
      "epss": 0.785,
      "actors": [
        "Volt Typhoon / Bronze Silhouette",
        "G0004 Ke3chang",
        "G0035 Dragonfly",
        "G0037 FIN6",
        "G0038 Stealth Falcon",
        "G0046 FIN7",
        "G0049 OilRig",
        "G0050 APT32",
        "G0053 FIN5",
        "G0067 APT37",
        "G0073 APT19",
        "G0087 APT39",
        "G0107 Whitefly",
        "G0117 Fox Kitten",
        "G0124 Windigo",
        "G0129 Mustang Panda",
        "G1031 Saint Bear",
        "G1035 Winter Vivern",
        "G0001 Axiom",
        "G0007 APT28",
        "G0016 APT29",
        "G0027 Threat Group-3390",
        "G0034 Sandworm Team",
        "G0045 menuPass",
        "G0059 Magic Hound",
        "G0065 Leviathan",
        "G0069 MuddyWater",
        "G0093 GALLIUM",
        "G0094 Kimsuky",
        "G0096 APT41",
        "G0098 BlackTech",
        "G0106 Rocke",
        "G0108 Blue Mockingbird",
        "G0115 GOLD SOUTHFIELD",
        "G0123 Volatile Cedar",
        "G0125 HAFNIUM",
        "G0135 BackdoorDiplomacy",
        "G1003 Ember Bear",
        "G1006 Earth Lusca",
        "G1009 Moses Staff",
        "G1016 FIN13",
        "G1017 Volt Typhoon",
        "G1021 Cinnamon Tempest",
        "G1022 ToddyCat",
        "G1023 APT5",
        "G1030 Agrius",
        "G1032 INC Ransom",
        "G1040 Play",
        "G1041 Sea Turtle",
        "G1043 BlackByte",
        "G1045 Salt Typhoon",
        "G1048 UNC3886",
        "G1051 Medusa Group",
        "G1053 Storm-0501",
        "G1054 MirrorFace",
        "G1055 VOID MANTICORE",
        "G1056 TeamPCP",
        "G1057 ShinyHunters",
        "G0009 Deep Panda",
        "G0081 Tropic Trooper",
        "G0082 APT38",
        "G0131 Tonto Team",
        "G1012 CURIUM"
      ],
      "techniques": [
        "T1059",
        "T1190",
        "T1505.003",
        "T1552"
      ],
      "block_sources": [
        {
          "name": "KV-Botnet",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-21887",
          "actors": [
            "Volt Typhoon / Bronze Silhouette",
            "G0004 Ke3chang",
            "G0035 Dragonfly"
          ],
          "actors_c": [
            {
              "n": "Volt Typhoon / Bronze Silhouette",
              "cc": "CN"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0035 Dragonfly",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-21887",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "VoltTyphoon Proxy",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-21887",
          "actors": [
            "Volt Typhoon / Bronze Silhouette",
            "G0004 Ke3chang",
            "G0035 Dragonfly"
          ],
          "actors_c": [
            {
              "n": "Volt Typhoon / Bronze Silhouette",
              "cc": "CN"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0035 Dragonfly",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-21887",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "ASPXSpy",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-21887",
          "actors": [
            "Volt Typhoon / Bronze Silhouette",
            "G0004 Ke3chang",
            "G0035 Dragonfly"
          ],
          "actors_c": [
            {
              "n": "Volt Typhoon / Bronze Silhouette",
              "cc": "CN"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0035 Dragonfly",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-21887",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        },
        {
          "name": "AdFind",
          "type": "malware",
          "attribution": "OTX",
          "relevance": "exploits CVE-2024-21887",
          "actors": [
            "Volt Typhoon / Bronze Silhouette",
            "G0004 Ke3chang",
            "G0035 Dragonfly"
          ],
          "actors_c": [
            {
              "n": "Volt Typhoon / Bronze Silhouette",
              "cc": "CN"
            },
            {
              "n": "G0004 Ke3chang",
              "cc": "RU"
            },
            {
              "n": "G0035 Dragonfly",
              "cc": "RU"
            }
          ],
          "sectors": [
            "Defense",
            "Technology",
            "Government"
          ],
          "seen": "2025-08-19",
          "summary": "OTX-tracked malware; actively targets enterprise assets exploiting CVE-2024-21887",
          "counts": {
            "hash": 25,
            "domain": 30,
            "ip": 15
          },
          "hashes": [
            "00759d29178baabcbe9682a953c64e179fd24d86dac0d6abdc8e5070216923f2",
            "0269c367eff172f6bfcb54ed717a3f9520be4130c4ab4d2f4a5c95c8dbaead5b"
          ],
          "domains": [
            "api.digikalas.online",
            "c2.saintpetersburgresident.ru",
            "connect-microsoft.com"
          ],
          "ips": [
            "103.45.65.93",
            "150.40.127.145:3778",
            "176.65.139.154:80"
          ]
        }
      ]
    }
  ],
  "counts": {
    "total_threats": 11,
    "act": 4,
    "attend": 4,
    "monitor": 1,
    "watch": 1,
    "track": 1
  }
};
