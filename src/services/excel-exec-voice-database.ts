import { CONTROL_EFFORT_MAP } from "./excel-effort-map";

export interface ExcelControlVoice {
  controlId: string;
  sentence: string;
  cisoVoice?: string;
  tech: string;
  category?: string;
  skillPersona?: string;
  effortBand?: string;
}

export function getSkillPersona(ctrl: { controlId?: string; skillPersona?: string; skill?: string; tech?: string; category?: string }): string {
  if (ctrl.skill) {
    const s = ctrl.skill.trim().toUpperCase();
    if (s.includes('L1')) return 'L1';
    if (s.includes('L3')) return 'L3';
    if (s.includes('L2')) return 'L2';
    return ctrl.skill;
  }
  if (ctrl.skillPersona) {
    const s = ctrl.skillPersona.trim().toUpperCase();
    if (s.includes('L1')) return 'L1';
    if (s.includes('L3')) return 'L3';
    if (s.includes('L2')) return 'L2';
    return ctrl.skillPersona;
  }
  const cid = (ctrl.controlId || "").trim();
  if (CONTROL_EFFORT_MAP[cid]?.skill) {
    const s = CONTROL_EFFORT_MAP[cid].skill.trim().toUpperCase();
    if (s.includes('L1')) return 'L1';
    if (s.includes('L3')) return 'L3';
    if (s.includes('L2')) return 'L2';
  }

  const upperCid = cid.toUpperCase();
  const cat = (ctrl.category || "").toUpperCase();

  if (upperCid.includes("-ARCH-") || cat.includes("ARCHITECTURE")) {
    return "L3";
  }
  if (upperCid.includes("-GOV-") || upperCid.includes("-POL-") || cat.includes("GOVERNANCE") || cat.includes("POLICY")) {
    return "L3";
  }
  if (upperCid.includes("-SYS-") || upperCid.includes("-OPS-") || cat.includes("SYSTEM") || cat.includes("OPERATIONS")) {
    return "L1";
  }
  if (upperCid.includes("-NET-") || upperCid.includes("-IPS-") || upperCid.includes("-INT-")) {
    return "L2";
  }
  return "L2";
}

export function getEffortBand(ctrl: { controlId?: string; effortBand?: string; category?: string }): string {
  if (ctrl.effortBand) return ctrl.effortBand;
  const cid = (ctrl.controlId || "").trim();
  if (CONTROL_EFFORT_MAP[cid]?.effort) return CONTROL_EFFORT_MAP[cid].effort;

  const upperCid = cid.toUpperCase();
  const cat = (ctrl.category || "").toUpperCase();

  if (upperCid.includes("-ARCH-") || upperCid.includes("-MIG-") || cat.includes("ARCHITECTURE")) {
    return "Project";
  }
  if (upperCid.includes("-SYS-") || upperCid.includes("-OPS-") || cat.includes("SYSTEM")) {
    return "Light";
  }
  return "Moderate";
}

export const EXCEL_EXEC_VOICES_BY_CATEGORY: Record<string, ExcelControlVoice[]> = {
  "Architecture & Placement": [
    {
      "controlId": "CyQ-AM-ARCH-01",
      "sentence": "A critical business risk. An appliance in the wrong position or mode sees the wrong traffic and misses malware it should catch. This has been seen in the real world \u2014 ransomware crews routinely enter through paths that were never routed through malware inspection. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Perimeter deployment \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-AM-ARCH-02",
      "sentence": "A high business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Internal / east-west coverage \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-AM-ARCH-05",
      "sentence": "A medium business risk. An appliance in the wrong position or mode sees the wrong traffic and misses malware it should catch. This has been seen in the real world \u2014 ransomware crews routinely enter through paths that were never routed through malware inspection. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Fail-open / fail-closed \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-AM-ARCH-08",
      "sentence": "A high business risk. Placed on the wrong side of a proxy or NAT, the appliance attributes every detection to the proxy address, so responders cannot find the truly infected host. This has been seen in the real world \u2014 botnets like TrickBot and Emotet kept beaconing while responders chased a single shared IP instead of the compromised endpoint. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Internal-side placement \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-AM-ARCH-09",
      "sentence": "A high business risk. If the sensor's monitoring interface pairs are not segregated, the security appliance itself can bridge two segments and become the lateral-movement path attackers use. This has been seen in the real world \u2014 WannaCry spread across flat networks in hours by moving laterally between segments that should have been isolated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Interface segregation \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-AM-ARCH-10",
      "sentence": "A high business risk. A one-directional or lossy SPAN/TAP feed silently blinds the malware sensor, so threats cross the network on traffic it never sees. This has been seen in the real world \u2014 WannaCry crossed networks in hours on traffic that mis-configured mirror ports never delivered to the sensor. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Mirror feed completeness \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-IPS-ARCH-01",
      "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 No IPS is deployed at the internet-facing perimeter.",
      "tech": "IPS",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-IPS-ARCH-02",
      "sentence": "A high business risk. An IPS in the wrong position or mode sees the wrong traffic and misses attacks it should block. This has been exploited in the real world \u2014 state-linked actors mass-exploited unpatched edge network devices to break into enterprise networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path (T1210) \u2014 No IPS inspects traffic between internal zones.",
      "tech": "IPS",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-IPS-ARCH-03",
      "sentence": "A high business risk. An IPS in the wrong position or mode sees the wrong traffic and misses attacks it should block. This has been exploited in the real world \u2014 state-linked actors mass-exploited unpatched edge network devices to break into enterprise networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path (T1210) \u2014 No IPS inspects east-west data-centre traffic.",
      "tech": "IPS",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-IPS-ARCH-04",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The IPS is on a SPAN/TAP, not inline, so it cannot block.",
      "tech": "IPS",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-IPS-ARCH-05",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The IPS is in detection-only mode, not actively blocking.",
      "tech": "IPS",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-MSEG-ARCH-01",
      "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - East-west enforcement (DFW/agent) \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-MSEG-ARCH-02",
      "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Workload / VM coverage \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-MSEG-ARCH-03",
      "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Workload-layer enforcement \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-MSEG-ARCH-04",
      "sentence": "A high business risk. Without resilient backup and recovery of the policy engine, an outage or attack on the controller drops enforcement and leaves workloads exposed. This has been seen in the real world - NotPetya destroyed Maersk's systems, which recovered only because one domain-controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path - Enforcement HA / fail-safe \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-MSEG-VIS-03",
      "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Layer-7 process visibility/enforcement \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-MSEG-ARCH-05",
      "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Heterogeneous platform coverage \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NAC-ARCH-03",
      "sentence": "A high business risk. A NAC console reachable from user VLANs is a high-value target that governs all access.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a NAC console reachable from user VLANs is a high-value target that governs all access.",
      "tech": "NAC",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NAC-ARCH-04",
      "sentence": "A high business risk. An undefined failure mode means an outage silently drops all access control or all connectivity.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 an undefined failure mode means an outage silently drops all access control or all connectivity.",
      "tech": "NAC",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-01",
      "sentence": "A Critical business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 No dedicated perimeter firewall separating your internal network from the internet in place. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-02",
      "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 You do not deploy multiple layers of firewalls (e.g. perimeter, internal/core, data-centre) on a defence-in-depth basis, rather than relying on a single firewall. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Delivery, Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-03",
      "sentence": "A Critical business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 If you operate a single firewall, have you used it to create separate DMZ zones so internet-facing servers are isolated from internal systems \u2014 not in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-04",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Where you operate multiple firewall layers, do you use firewalls from different vendors at different layers to reduce common-vulnerability risk \u2014 not in place. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-05",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 If you operate multiple firewalls, are internal firewalls positioned to control traffic between WAN/branch sites and the data centre \u2014 not in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-06",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Within the data centre, are server groups (e.g. web, application, database tiers) segmented into separate zones rather than sharing one flat zone \u2014 not in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-07",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 No divided the network into zones based on business function or application role (e.g. outside-in, inside-out, internal-only) in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-08",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 High-risk or untrusted networks (guest Wi-Fi, IoT/OT, BYOD, lab, PCI) placed in dedicated zones are not isolated from the corporate network. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-09",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Traffic from third parties/partners (vendor links, MPLS extranet) is not terminated into a dedicated zone rather than the general internal network. ATT&CK Initial Access (T1199 Trusted Relationship). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-10",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 You do not maintain a current network/segmentation diagram showing all zones and the firewalls that enforce their boundaries. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-11",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 No any cloud or hybrid workloads (e.g. IaaS, public-cloud-hosted servers/applications) in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-12",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 You do not extend your segmentation model to those workloads using cloud-native or virtual firewalls. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-13",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Security Fabric is not configured and connected to other components for centralized management and threat sharing. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-14",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Configuration changes pushed and controlled centrally so device configs can't drift from an are not approved baseline. ATT&CK Defense Impairment (T1686 Disable or Modify System Firewall). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-15",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The central management server itself hardened, with its administrative access tightly is not restricted. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-16",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Membership of the Security Fabric / management integration is not limited to authorised, authenticated components only. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-18",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The NMS is not deployed in a separate segment, segregated from the enterprise network by the NGFW. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-19",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 All NGFWs integrated with a centralised management server to enforce uniform policies and profiles \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-20",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Intra-zone traffic restricted (not always is not allowed. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-01",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Multiple virtual firewall instances (e.g. VDOMs / virtual systems) are not configured on a single physical appliance. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-02",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Inter-instance (inter-VDOM) traffic denied by default, with links between virtual firewalls explicitly defined and permitted only where is not required. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-03",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Per-instance resource limits (sessions, policies, memory/CPU) are not configured so one virtual firewall cannot exhaust the shared appliance and starve others. ATT&CK Impact (T1499 Endpoint Denial of Service). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-04",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Administrator roles scoped per virtual firewall so an admin of one instance cannot view or modify another \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-05",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Shared global properties (firmware, global system settings, certificates, DNS/NTP, global admin accounts) recognised as common to all instances, with changes are not assessed for impact across every virtual firewall. ATT&CK NA (\u2014). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-06",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Does each virtual firewall maintain its own independent policy/rulebase appropriate to its security zone or tenant \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-07",
      "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 The management/root virtual firewall (which controls the others) restricted and hardened, with administrative access tightly is not limited. ATT&CK Defense Impairment (T1686.002 Network Device Firewall). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-08",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Interfaces, VLANs and routing tables are not isolated per virtual firewall so traffic and routes do not leak between instances. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VFW-09",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Logging segregated per virtual firewall so each instance's events are independently is not captured and attributable. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-25",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Micro-segmentation (or similar technology) implemented to compartmentalise and isolate individual applications/workloads, finer than network-zone level \u2014 not in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-26",
      "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Applications/systems that process or store sensitive data are not isolated from non-sensitive systems via micro-segmentation. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-27",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Production and non-production (dev/test) systems segregated via micro-segmentation \u2014 not in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-28",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 Fine-grained, default-deny policies enforced between the linked systems of an application, allowing only traffic are not required for application functionality. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-29",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Each micro-segment kept in its own VLAN/L2 domain so segments don't share a broadcast domain that bypasses firewall enforcement \u2014 not in place. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-INF-01",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 OEM-built appliances/equipment are not used to deploy the firewalls (rather than firewall software on commodity hardware). ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-INF-02",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 The firewalls are not deployed on a commercial bare-metal server or virtual environment. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-INF-04",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 The management server (managing the firewalls) is not deployed on OEM-built appliances/equipment. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-INF-05",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 The centralised management server is not deployed on a commercial bare-metal server or virtual environment. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-NGFW-VPN-01",
      "sentence": "A Medium business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The NGFW is not used as a VPN gateway for remote connectivity. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-13",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Dedicated / out-of-band mgmt \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-SDWAN-ARCH-02",
      "sentence": "A high business risk. An internet-exposed controller is a high-value, heavily-targeted single point of compromise for the whole fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 an internet-exposed controller is a high-value, heavily-targeted single point of compromise for the whole fabric.",
      "tech": "SDWAN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-SDWAN-ARCH-03",
      "sentence": "A high business risk. Exposed underlay reachability lets an attacker bypass the overlay and reach edges directly.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 exposed underlay reachability lets an attacker bypass the overlay and reach edges directly.",
      "tech": "SDWAN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-SWG-ARCH-01",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Inline / proxy in traffic path \u2014 not in place.",
      "tech": "SWG",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-SWG-ARCH-04",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 No direct-to-internet bypass \u2014 not in place.",
      "tech": "SWG",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-SWG-ARCH-05",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Segment BYOD/guest/IoT to internet-only \u2014 not in place.",
      "tech": "SWG",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-VPN-ARCH-01",
      "sentence": "A critical business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vuln Exploit path \u2014 Edge VPN termination \u2014 not in place.",
      "tech": "VPN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-VPN-ARCH-04",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Split-tunnel control \u2014 not in place.",
      "tech": "VPN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-VPN-ARCH-05",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vuln Exploit path \u2014 Fragment restriction on edge \u2014 not in place.",
      "tech": "VPN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-VPN-ARCH-06",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Edge DoS protection \u2014 not in place.",
      "tech": "VPN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-VPN-ARCH-07",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vuln Exploit path \u2014 Anti-spoofing (uRPF) \u2014 not in place.",
      "tech": "VPN",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-WL-ARCH-03",
      "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 AP site survey \u2014 not in place.",
      "tech": "Wireless",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-WL-ARCH-04",
      "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 AP physical protection \u2014 not in place.",
      "tech": "Wireless",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-WL-ARCH-05",
      "sentence": "A medium business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 Signal containment \u2014 not in place.",
      "tech": "Wireless",
      "category": "Architecture & Placement"
    },
    {
      "controlId": "CyQ-WL-ARCH-06",
      "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Centralised controller \u2014 not in place.",
      "tech": "Wireless",
      "category": "Architecture & Placement"
    }
  ],
  "Backup & Resilience": [
    {
      "controlId": "CyQ-AM-ARCH-03",
      "sentence": "A high business risk. Without resilient backups and failover, an outage or attack on the appliance leaves the network unscanned and slow to recover. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving backup after the malware wiped the rest. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 High availability \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-AM-PROC-04",
      "sentence": "A high business risk. Without resilient backups and failover, an outage or attack on the appliance leaves the network unscanned and slow to recover. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving backup after the malware wiped the rest. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a malware path \u2014 Config backup \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-AM-PROC-05",
      "sentence": "A high business risk. Without resilient backups and failover, an outage or attack on the appliance leaves the network unscanned and slow to recover. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving backup after the malware wiped the rest. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a malware path \u2014 Restore test \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-AM-ARCH-06",
      "sentence": "A high business risk. Without redundant power inside the appliance, a single power-supply failure drops the inline malware control offline and opens an unscanned path. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving node after the rest were lost. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Redundant power supply \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-AM-ARCH-07",
      "sentence": "A high business risk. Without an uninterruptible power supply, a voltage spike or outage disables the inline malware control and fails it open. This has been seen in the real world \u2014 data-centre power events have knocked inline inspection offline, leaving traffic unscanned until power returned. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 UPS power protection \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-IPS-ARCH-06",
      "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 Fail-open/closed behaviour is not defined for inline sensors.",
      "tech": "IPS",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-IPS-ARCH-07",
      "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 The IPS is not deployed as an HA pair.",
      "tech": "IPS",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-IPS-PROC-04",
      "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 IPS configuration is not backed up on a schedule.",
      "tech": "IPS",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-IPS-PROC-05",
      "sentence": "A low business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 IPS backups have not been restore-tested.",
      "tech": "IPS",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-IPS-PROC-08",
      "sentence": "A medium business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 IPS configuration backups are stored without encryption or a protected channel",
      "tech": "IPS",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NAC-ARCH-01",
      "sentence": "A high business risk. A NAC outage without HA either fails access open (no control) or fails closed (business outage).",
      "cisoVoice": "Leaves a Availability path \u2014 a NAC outage without HA either fails access open (no control) or fails closed (business outage).",
      "tech": "NAC",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NAC-PROC-02",
      "sentence": "A high business risk. A failure loses the NAC policy with no quick restore, dropping all access control.",
      "cisoVoice": "Leaves a Availability path \u2014 a failure loses the NAC policy with no quick restore, dropping all access control.",
      "tech": "NAC",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NAC-PROC-04",
      "sentence": "A medium business risk. Unencrypted backups and support bundles leak secrets and policy data if the store is stolen.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 unencrypted backups and support bundles leak secrets and policy data if the store is stolen.",
      "tech": "NAC",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-01",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Config changes saved regularly (e.g., config-state saved) \u2014 not in place. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-17",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Snapshot/HA sync is not set up for failover. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-02",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 No process for scheduled backups of the firewall configuration in place. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-03",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 The scheduled backups automated \u2014 not in place. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-04",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 Automated backups verified as successful (e.g. a success/failure notification or log is checked each cycle) \u2014 not in place. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-05",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 The manual backup procedure documented and is not assigned to a responsible owner. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-06",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 Completion of each manual backup is not recorded and verified. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-07",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 Backups stored securely off-device (encrypted, and held offsite or on a central server) \u2014 not in place. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-BAK-08",
      "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware path \u2014 Backup restores periodically are not tested to confirm they work. ATT&CK Impact (T1490 Inhibit System Recovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-21",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The HA reserved management interface is not configured. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-22",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 The NGFWs are not deployed in a cluster for high availability/redundancy to ensure uninterrupted traffic flow. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-23",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Passive link state and preemption are not configured. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-NGFW-ARCH-24",
      "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Link/path monitoring is not configured between cluster members so the standby unit becomes active on critical failure of the primary. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-RTSW-RES-01",
      "sentence": "A high business risk. With no resilient, restore-tested backups an outage or wipe of a core device leaves the network down and slow to recover. This has been seen in the real world - NotPetya destroyed Maersk's network, which recovered only because one domain controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path - Device redundancy (HSRP/VRRP/stack) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-RTSW-RES-02",
      "sentence": "A high business risk. With no resilient, restore-tested backups an outage or wipe of a core device leaves the network down and slow to recover. This has been seen in the real world - NotPetya destroyed Maersk's network, which recovered only because one domain controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path - Scheduled config backup \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-RTSW-RES-03",
      "sentence": "A high business risk. With no resilient, restore-tested backups an outage or wipe of a core device leaves the network down and slow to recover. This has been seen in the real world - NotPetya destroyed Maersk's network, which recovered only because one domain controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path - Config backup restore-test \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-SDWAN-ARCH-01",
      "sentence": "A high business risk. A control-plane outage without HA can drop or freeze the entire overlay fabric.",
      "cisoVoice": "Leaves a Availability path \u2014 a control-plane outage without HA can drop or freeze the entire overlay fabric.",
      "tech": "SDWAN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-SDWAN-PROC-02",
      "sentence": "A high business risk. A failure loses the fabric configuration with no quick restore.",
      "cisoVoice": "Leaves a Availability path \u2014 a failure loses the fabric configuration with no quick restore.",
      "tech": "SDWAN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-SDWAN-PROC-03",
      "sentence": "A high business risk. An untested backup may not restore the fabric when it is needed most.",
      "cisoVoice": "Leaves a Availability path \u2014 an untested backup may not restore the fabric when it is needed most.",
      "tech": "SDWAN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-SWG-ARCH-02",
      "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 High availability \u2014 not in place.",
      "tech": "SWG",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-SWG-PROC-03",
      "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Config backup \u2014 not in place.",
      "tech": "SWG",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-SWG-PROC-04",
      "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Restore test \u2014 not in place.",
      "tech": "SWG",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-VPN-ARCH-02",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 High availability \u2014 not in place.",
      "tech": "VPN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-VPN-PROC-02",
      "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Config backup \u2014 not in place.",
      "tech": "VPN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-VPN-PROC-03",
      "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Restore test \u2014 not in place.",
      "tech": "VPN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-VPN-AUTH-05",
      "sentence": "A medium business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Redundant authentication servers \u2014 not in place.",
      "tech": "VPN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-VPN-PROC-06",
      "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 VPN compromise IR / recovery plan \u2014 not in place.",
      "tech": "VPN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-VPN-PROC-07",
      "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Encrypted config backups \u2014 not in place.",
      "tech": "VPN",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-WL-ARCH-07",
      "sentence": "A high business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Controller high availability \u2014 not in place.",
      "tech": "Wireless",
      "category": "Backup & Resilience"
    },
    {
      "controlId": "CyQ-WL-SYS-10",
      "sentence": "A medium business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Encrypted configuration backup \u2014 not in place.",
      "tech": "Wireless",
      "category": "Backup & Resilience"
    }
  ],
  "Capacity & Licensing": [
    {
      "controlId": "CyQ-AM-ARCH-04",
      "sentence": "A high business risk. An undersized or unlicensed appliance drops or bypasses traffic under load, opening an unscanned path for malware. This has been seen in the real world \u2014 organisations have suffered breaches through inspection paths that silently failed open under peak load. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Capacity / sizing \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-AM-SYS-04",
      "sentence": "A high business risk. An undersized or unlicensed appliance drops or bypasses traffic under load, opening an unscanned path for malware. This has been seen in the real world \u2014 organisations have suffered breaches through inspection paths that silently failed open under peak load. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Subscription validity \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-IPS-ARCH-08",
      "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 The IPS is not sized/validated for peak (including decrypted) traffic.",
      "tech": "IPS",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-IPS-SYS-03",
      "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 The signature/threat-intel subscription is not active.",
      "tech": "IPS",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-NAC-ARCH-02",
      "sentence": "A medium business risk. An undersized NAC drops or delays authentications under peak load, forcing bypass.",
      "cisoVoice": "Leaves a Availability path \u2014 an undersized NAC drops or delays authentications under peak load, forcing bypass.",
      "tech": "NAC",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-NAC-SYS-05",
      "sentence": "A medium business risk. An expired licence can drop posture, profiling feeds or enforcement capacity.",
      "cisoVoice": "Leaves a Availability path \u2014 an expired licence can drop posture, profiling feeds or enforcement capacity.",
      "tech": "NAC",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-NGFW-LIC-01",
      "sentence": "A High risk. When a license lapses, the firewall quietly stops getting new threat signatures and updates \u2014 it keeps running but stops catching new attacks.",
      "cisoVoice": "A gap here is a Malware / Drive-by, Vulnerability Exploitation exposure on the All surface. ATT&CK NA (\u2014).",
      "tech": "NGFW",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-RTSW-SYS-05",
      "sentence": "A medium business risk. Devices left on end-of-life or unpatched firmware are exploited soon after a flaw becomes public. This has been seen in the real world - state actors have mass-exploited unpatched edge routers and switches to establish footholds in enterprise networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path - Licence / support active \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-SDWAN-ARCH-04",
      "sentence": "A medium business risk. An undersized fabric drops tunnels or degrades under peak encrypted load.",
      "cisoVoice": "Leaves a Availability path \u2014 an undersized fabric drops tunnels or degrades under peak encrypted load.",
      "tech": "SDWAN",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-05",
      "sentence": "A medium business risk. An expired subscription can drop threat updates, features or capacity across the fabric.",
      "cisoVoice": "Leaves a Availability path \u2014 an expired subscription can drop threat updates, features or capacity across the fabric.",
      "tech": "SDWAN",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-SWG-ARCH-03",
      "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Capacity / sizing \u2014 not in place.",
      "tech": "SWG",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-SWG-SYS-03",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Subscription validity \u2014 not in place.",
      "tech": "SWG",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-VPN-ARCH-03",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Concurrent-session sizing \u2014 not in place.",
      "tech": "VPN",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-VPN-SYS-03",
      "sentence": "A medium business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Licence validity \u2014 not in place.",
      "tech": "VPN",
      "category": "Capacity & Licensing"
    },
    {
      "controlId": "CyQ-WL-SYS-05",
      "sentence": "A medium business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a wireless attack path \u2014 Licence validity \u2014 not in place.",
      "tech": "Wireless",
      "category": "Capacity & Licensing"
    }
  ],
  "Hardening & Currency": [
    {
      "controlId": "CyQ-AM-SYS-01",
      "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Auto signature update \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-AM-SYS-02",
      "sentence": "A high business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Cloud / outbreak lookup \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-AM-SYS-03",
      "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Firmware currency \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-AM-SYS-05",
      "sentence": "A low business risk. Wrong clocks make malware alerts impossible to correlate across systems during an incident. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 NTP time sync \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-01",
      "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 IPS signatures are not kept current.",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-02",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 The IPS firmware/OS is not on a current, supported version.",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-04",
      "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 NTP time synchronisation is not configured on the IPS.",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-05",
      "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The geolocation database is not updated automatically on a schedule",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-06",
      "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The vulnerability database (VDB) is not updated automatically on a schedule",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-URL-02",
      "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The URL-filtering / threat-category database is not updated automatically",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-07",
      "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 NTP time synchronisation is not authenticated to trusted sources",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-08",
      "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 The appliance is not configured to use secure, trusted DNS resolvers",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-IPS-SYS-09",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 The appliance is not run in FIPS-validated / CC / UCAPL cryptographic mode",
      "tech": "IPS",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-MSEG-SYS-01",
      "sentence": "A high business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Platform / controller currency \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-MSEG-SYS-02",
      "sentence": "A medium business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a lateral-movement path - Licence for workload count \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-MSEG-SYS-03",
      "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - NTP on controller \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-MSEG-SYS-04",
      "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - CIS / vendor hardening \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-PROFILE-02",
      "sentence": "A low business risk. Stale profiling data mis-classifies new devices, letting them into the wrong segment.",
      "cisoVoice": "Leaves a Rogue Device path \u2014 stale profiling data mis-classifies new devices, letting them into the wrong segment.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-SYS-01",
      "sentence": "A critical business risk. An unsupported NAC version carries unpatched, exploitable flaws on a security-critical system.",
      "cisoVoice": "Leaves a Exploitation path \u2014 an unsupported NAC version carries unpatched, exploitable flaws on a security-critical system.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-SYS-02",
      "sentence": "A critical business risk. Slow patching leaves a known hole open on the system that governs all network access.",
      "cisoVoice": "Leaves a Exploitation path \u2014 slow patching leaves a known hole open on the system that governs all network access.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-SYS-03",
      "sentence": "A high business risk. Left-on services and open ports are easy footholds on the NAC platform.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 left-on services and open ports are easy footholds on the NAC platform.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-SYS-04",
      "sentence": "A low business risk. Drifted clocks break certificate validation and make NAC logs impossible to correlate.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 drifted clocks break certificate validation and make NAC logs impossible to correlate.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-ACC-06",
      "sentence": "A low business risk. Without a pre-login banner there is no legal notice or deterrent, weakening enforcement against unauthorised access.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 without a pre-login banner there is no legal notice or deterrent, weakening enforcement against unauthorised access.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NAC-SYS-06",
      "sentence": "A high business risk. Without connection and rate limits a connection flood can exhaust the NAC and drop access control for everyone.",
      "cisoVoice": "Leaves a Availability path \u2014 without connection and rate limits a connection flood can exhaust the NAC and drop access control for everyone.",
      "tech": "NAC",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-01",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Does the NGFW use an NTP server to synchronise its system time \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-02",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The NTP service centralised \u2014 a single organisation-standard source all devices point to \u2014 rather than each device syncing independently \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-03",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The centralised NTP server itself is not synchronised to a reliable upstream (e.g. stratum-1 / authoritative) source. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-04",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The external NTP source a reliable, trusted provider (e.g. a known NTP pool or authoritative source) \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-05",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 NTP is not configured with both a primary and a secondary server for redundancy. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-06",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 NTP authentication (e.g. symmetric keys) is not enabled so only trusted time sources are accepted. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-07",
      "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 If no NTP is used, is the system time and time zone set correctly for the organisation's location, with a process to correct clock drift \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-FW-01",
      "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 No defined process to regularly apply firmware upgrades and security patches/hotfixes, keeping all NGFWs on a current, vendor-supported OS in place. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-FW-02",
      "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 All NGFWs currently running the latest stable, vendor-supported firmware version \u2014 not in place. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-FW-03",
      "sentence": "A Low business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 USB ports used for firmware/config loading are not disabled or physically controlled, on the NGFWs. ATT&CK Defense Impairment (T1601 Modify System Image). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-FW-04",
      "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 End-of-life / end-of-support NGFW models are not identified and scheduled for replacement. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-FW-05",
      "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Firmware images verified (digital signature / checksum) and obtained only from the vendor before installation \u2014 not in place. ATT&CK Initial Access (T1195 Supply Chain Compromise). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-08",
      "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The NGFW relies on DNS for update/threat-feed lookups, FQDN-based policy rules and logging; broken DNS silently breaks all of these \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-09",
      "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A single DNS server is a SPOF; if it fails, FQDN rules, threat-feed updates and name resolution all break at once \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-10",
      "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Untrusted/public DNS can be poisoned or monitored, redirecting FQDN-based rules and update lookups to attacker-controlled hosts \u2014 not in place. ATT&CK Credential Access (T1557 Adversary-in-the-Middle). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-11",
      "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 No configured access warning banners on the NGFW in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-12",
      "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A pre-login warning banner is not displayed before the login prompt. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-13",
      "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A post-login banner shown after successful authentication \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-14",
      "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A Message of the Day (MOTD) banner is not configured on the NGFW. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-15",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Does the pre-login banner contain approved legal wording (unauthorised-access prohibition and monitoring/consent notice) \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-16",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A unique hostname is not set on the NGFW. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-17",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 Core dump is not enabled for troubleshooting. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-18",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 CDN is not enabled for improved GUI performance. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-UPD-01",
      "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Update server identity verification is not enabled. ATT&CK Initial Access (T1195 Supply Chain Compromise). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-INF-03",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 The firewall's bare-metal/virtual host is not hardened per leading benchmarks (CIS and/or vendor best practices). ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-INF-06",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 The management server's bare-metal/virtual host is not hardened per leading benchmarks (CIS and/or vendor best practices). ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-ACC-19",
      "sentence": "A High risk. If saved passwords and keys sit in the configuration in readable form, anyone who gets a copy of the config \u2014 a backup or a stolen file \u2014 can read every credential.",
      "cisoVoice": "A gap here is a Phishing / Credential Theft exposure on the All surface. ATT&CK Credential Access (T1552 Unsecured Credentials).",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-ACC-20",
      "sentence": "A Medium risk. If password recovery is left on, someone who can reach the console can wipe the admin password and take over the firewall completely.",
      "cisoVoice": "A gap here is a Phishing / Credential Theft exposure on the All surface. ATT&CK Credential Access (T1556.004 Modify Authentication Process: Network Device Authentication).",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-ACC-49",
      "sentence": "A Low business risk. If the device hostname is displayed on the login page, unauthenticated attackers can fingerprint the device and tailor reconnaissance before ever authenticating. This hands attackers a head start on targeting the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 the login page discloses the device hostname to unauthenticated users. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-POL-61",
      "sentence": "A Low business risk. If the device honours or sends ICMP redirects, an attacker can inject redirect messages to alter routing and reroute traffic for interception. Rerouted traffic can be silently captured or manipulated. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Network Scanning path \u2014 the device still honours or sends ICMP redirects. ATT&CK Credential Access (T1557 Adversary-in-the-Middle). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-ACC-55",
      "sentence": "A Low business risk. Unused or unhardened auxiliary/console ports give anyone with physical access an avenue to a live session, and no logout-on-disconnect can leave sessions open. Physical-access abuse can bypass network controls entirely. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 auxiliary/console ports are unhardened with no logout-on-disconnect. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-IDN-53",
      "sentence": "A High business risk. Without strong password hashing at rest, a leaked config or backup lets attackers crack weakly hashed admin passwords offline. Cracked admin passwords grant durable control of the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 local passwords use a weak/legacy hash. ATT&CK Credential Access (T1552 Unsecured Credentials). Kill-chain: Actions on Objectives.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-21",
      "sentence": "A Medium business risk. Without a process to track the vendor's PSIRT advisories, critical firewall CVEs and zero-days can go unnoticed and unmitigated between scheduled firmware releases. This lengthens exposure to known but unassessed vulnerabilities. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 no process monitors vendor CERT advisories between firmware releases. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-SYS-22",
      "sentence": "A Low business risk. Without interim virtual patching when a firmware fix is delayed, the firewall stays exposed to a known, publicly disclosed vulnerability until the patch is finally applied. This leaves an avoidable exposure window on the device itself. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 no interim virtual patching mitigates delayed firmware fixes. ATT&CK Defense Impairment (T1687 Exploitation for Defense Impairment). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-ACC-63",
      "sentence": "A Medium business risk. Relying on passwords alone for SSH admin access leaves the CLI exposed to brute-force and credential-guessing attacks. This weakens authentication on the admin CLI. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SSH CLI access relies on passwords alone without public-key authentication. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-POL-70",
      "sentence": "A Low business risk. If outbound rules do not require known or authenticated users, anonymous hosts can reach external resources and their traffic cannot be attributed to a user. This undermines egress attribution and control. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 outbound rules do not require known/authenticated users. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-ACC-67",
      "sentence": "A Medium business risk. If SSH TCP/port forwarding is enabled, the management SSH service can be abused to tunnel traffic and pivot past firewall filters or ACLs. This turns the management SSH service into a bypass channel. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SSH TCP/port forwarding is enabled on the management service. ATT&CK Command and Control (T1572 Protocol Tunneling). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-NGFW-POL-73",
      "sentence": "A High business risk. Predictable IP identification values let fingerprinting tools infer the presence and type of the appliance, aiding targeted reconnaissance. This helps attackers profile the device before attacking. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Reconnaissance / Fingerprinting path \u2014 Randomize IP ID is disabled, leaving predictable IP identification values. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-01",
      "sentence": "A critical business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - SSHv2 only / Telnet disabled \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-02",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Secure mgmt protocols only \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-03",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - SNMPv3 only (no v1/v2c) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-06",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Disable unused services \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-10",
      "sentence": "A low business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Login banner \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-11",
      "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Idle / exec session timeout \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-12",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Encrypted password storage \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-CP-01",
      "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Routing Attack path - Routing-protocol authentication \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-CP-05",
      "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Spoofing path - Disable source-routing / redirects / proxy-ARP \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-L2-05",
      "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path - Disable unused ports \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-01",
      "sentence": "A critical business risk. Devices left on end-of-life or unpatched firmware are exploited soon after a flaw becomes public. This has been seen in the real world - state actors have mass-exploited unpatched edge routers and switches to establish footholds in enterprise networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Exploitation path - OS / firmware currency \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-02",
      "sentence": "A high business risk. Devices left on end-of-life or unpatched firmware are exploited soon after a flaw becomes public. This has been seen in the real world - state actors have mass-exploited unpatched edge routers and switches to establish footholds in enterprise networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Patch SLA \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-03",
      "sentence": "A low business risk. Without synchronised time, logs cannot be correlated and an intrusion timeline cannot be reconstructed. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Authenticated NTP sync \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-04",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - CIS / vendor hardening \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-INT-01",
      "sentence": "A high business risk. Without secure boot, tampered or implanted firmware can run undetected on the device.",
      "cisoVoice": "Leaves a Exploitation path \u2014 without secure boot, tampered or implanted firmware can run undetected on the device.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-INT-02",
      "sentence": "A medium business risk. Without a hardware trust anchor and integrity verification, firmware implants persist unseen \u2014 a known nation-state technique.",
      "cisoVoice": "Leaves a Exploitation path \u2014 without a hardware trust anchor and integrity verification, firmware implants persist unseen \u2014 a known nation-state technique.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-14",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Local-account password policy \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-15",
      "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Login brute-force protection / lockout \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-18",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Strong SSH ciphers / MACs / KEX only \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-19",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Minimum TLS on HTTPS / REST management \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-06",
      "sentence": "A high business risk. An unprotected bootloader / ROMMON lets anyone with brief console or physical access bypass authentication, reset the password and take over the device.",
      "cisoVoice": "Leaves a Exploitation path \u2014 an unprotected bootloader lets an attacker with console access reset credentials and take over the device.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-07",
      "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - USB / removable-media ports disabled \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-SYS-08",
      "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Front-panel / physical access hardening \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-CP-07",
      "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Routing Attack path - FHRP (HSRP/VRRP/GLBP) authentication \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-CP-08",
      "sentence": "A medium business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Routing Attack path - Routing passive-interface on access ports \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-20",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - SSH public-key authentication \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-01",
      "sentence": "A critical business risk. An unsupported SD-WAN version carries unpatched, exploitable flaws on internet-facing devices.",
      "cisoVoice": "Leaves a Exploitation path \u2014 an unsupported SD-WAN version carries unpatched, exploitable flaws on internet-facing devices.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-02",
      "sentence": "A critical business risk. SD-WAN gear is actively exploited; slow patching leaves a known internet-facing hole open.",
      "cisoVoice": "Leaves a Exploitation path \u2014 SD-WAN gear is actively exploited; slow patching leaves a known internet-facing hole open.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-03",
      "sentence": "A high business risk. Left-on services and default settings are easy footholds on the SD-WAN platform.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 left-on services and default settings are easy footholds on the SD-WAN platform.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-04",
      "sentence": "A low business risk. Drifted clocks break certificate validation and make fabric logs impossible to correlate.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 drifted clocks break certificate validation and make fabric logs impossible to correlate.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-06",
      "sentence": "A high business risk. Stale IPS signatures leave the sensor blind to recently disclosed CVEs even on a patched box.",
      "cisoVoice": "Leaves a Exploitation path \u2014 Stale IPS signatures leave the sensor blind to recently disclosed CVEs even on a patched box.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-07",
      "sentence": "A high business risk. Deprecated SSH/TLS algorithms on the management plane let an attacker downgrade or MITM admin sessions.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Deprecated SSH/TLS algorithms on the management plane let an attacker downgrade or MITM admin sessions.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SDWAN-SYS-08",
      "sentence": "A medium business risk. Open access ports let an attacker attach a rogue device or flood the CAM table at the branch LAN edge.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 Open access ports let an attacker attach a rogue device or flood the CAM table at the branch LAN edge.",
      "tech": "SDWAN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SWG-SYS-01",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Category / signature auto-update \u2014 not in place.",
      "tech": "SWG",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SWG-SYS-02",
      "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 OS version / patching \u2014 not in place.",
      "tech": "SWG",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SWG-SYS-04",
      "sentence": "A low business risk. Stale definitions or drifted clocks weaken detection and cripple investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 NTP time sync \u2014 not in place.",
      "tech": "SWG",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-SWG-SYS-05",
      "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 CIS / vendor hardening \u2014 not in place.",
      "tech": "SWG",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-01",
      "sentence": "A critical business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Firmware / OS currency \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-02",
      "sentence": "A critical business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Patch SLA \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-04",
      "sentence": "A low business risk. Without accurate time, VPN logs and certificate validity cannot be trusted, breaking investigations and auth. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 NTP time sync \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-05",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 CIS / vendor hardening \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-06",
      "sentence": "A medium business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Config secret encryption at rest \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-07",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Disable unused ports & services \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-08",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Firmware image integrity verification \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-09",
      "sentence": "A low business risk. Without accurate time, VPN logs and certificate validity cannot be trusted, breaking investigations and auth. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Authenticated NTP \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-10",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Routing protocol authentication \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-VPN-SYS-11",
      "sentence": "A medium business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vuln Exploit path \u2014 Suppress version/banner disclosure \u2014 not in place.",
      "tech": "VPN",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-ENC-06",
      "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 Disable WPS \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-01",
      "sentence": "A critical business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Controller / AP firmware currency \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-02",
      "sentence": "A high business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Patch SLA \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-03",
      "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 NTP sync \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-04",
      "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 CIS / vendor hardening \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-ACC-09",
      "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Login banner \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-06",
      "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 USB install disabled \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-07",
      "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Authenticated NTP \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-08",
      "sentence": "A high business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 PSIRT advisory monitoring \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-09",
      "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Control-plane protection \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    },
    {
      "controlId": "CyQ-WL-SYS-11",
      "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Stored-secret encryption \u2014 not in place.",
      "tech": "Wireless",
      "category": "Hardening & Currency"
    }
  ],
  "Threat Prevention & Detection": [
    {
      "controlId": "CyQ-AM-SEC-01",
      "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 File-type scanning \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-02",
      "sentence": "A critical business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Archive / encoded scanning \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-03",
      "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Block & remediate \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-04",
      "sentence": "A high business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 AI / ML detection \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-05",
      "sentence": "A medium business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Grayware / PUA detection \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-06",
      "sentence": "A high business risk. Compromised hosts beacon out to attacker command-and-control when malicious callbacks aren't detected and blocked. This has been seen in the real world \u2014 the TrickBot and Emotet botnets used C2 callbacks to pull follow-on ransomware onto infected networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Block C2 beaconing \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-07",
      "sentence": "A high business risk. Compromised hosts beacon out to attacker command-and-control when malicious callbacks aren't detected and blocked. This has been seen in the real world \u2014 the TrickBot and Emotet botnets used C2 callbacks to pull follow-on ransomware onto infected networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 DNS sinkhole (identify) \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-08",
      "sentence": "A high business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 C2 / spyware by severity \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-10",
      "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Applied to all traffic \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-AM-SEC-11",
      "sentence": "A high business risk. Without containment, one infected host lets malware move laterally and seed ransomware across the estate. This has been seen in the real world \u2014 NotPetya spread laterally across flat networks and destroyed systems at Maersk and Merck within minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Quarantine / containment \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-01",
      "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 Critical-severity protections are not set to block.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-02",
      "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 High-severity protections are not set to block.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-03",
      "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 Medium-severity protections are not set to block.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-04",
      "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The IPS does not block known vulnerability-exploit attempts.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-05",
      "sentence": "A high business risk. Attackers use evasion and protocol tricks to bypass inspection that isn't hardened against them. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Protocol Misuse path (T1190) \u2014 The IPS does not block protocol anomalies.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-06",
      "sentence": "A critical business risk. Malware slips through when files aren't inspected inline, reaching endpoints and spreading. This has been exploited in the real world \u2014 the Emotet network infected organisations worldwide through malicious files before takedown. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path (T1204) \u2014 The IPS does not block network-delivered malware.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-07",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path (T1572) \u2014 The IPS does not block protocol-tunnelled command-and-control.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-08",
      "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 The IPS does not mitigate network floods / DDoS.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-09",
      "sentence": "A critical business risk. Unfiltered web-application attacks (injection, deserialisation) reach vulnerable apps behind the sensor. This has been exploited in the real world \u2014 Log4Shell was mass-exploited against public-facing applications within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Web Application Attack path (T1190) \u2014 The IPS does not block web-application attacks.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-10",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path (T1071) \u2014 The IPS does not block outbound C2 / botnet traffic.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-11",
      "sentence": "A high business risk. Attackers use evasion and protocol tricks to bypass inspection that isn't hardened against them. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path (T1027) \u2014 Fragment/stream reassembly is not enabled, allowing evasion.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-12",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 Virtual patching is not enabled for vulnerable systems.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-13",
      "sentence": "A medium business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Reconnaissance path (T1595) \u2014 IP-reputation feeds are not used to block malicious sources.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-14",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 Cloud/ML analysis for unknown threats is not enabled.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-15",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 No active IPS profile is applied to in-scope segments.",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-URL-01",
      "sentence": "A medium business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Reconnaissance path (T1595) \u2014 URL filtering is not enabled to block malicious/high-risk URL categories",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-16",
      "sentence": "A high business risk. Attackers use evasion and protocol tricks to bypass inspection that isn't hardened against them. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Protocol Misuse path (T1190) \u2014 IPS protections are applied by port/protocol only, not by identified application",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-IPS-SEC-17",
      "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path (T1190) \u2014 The default policy action allows, rather than blocks, unmatched traffic",
      "tech": "IPS",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NAC-PROFILE-01",
      "sentence": "A high business risk. Without profiling, unmanaged and rogue devices are indistinguishable from trusted ones.",
      "cisoVoice": "Leaves a Rogue Device path \u2014 without profiling, unmanaged and rogue devices are indistinguishable from trusted ones.",
      "tech": "NAC",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NAC-PROFILE-03",
      "sentence": "A high business risk. Without anomaly detection, an attacker spoofs a trusted device's identity to gain its access.",
      "cisoVoice": "Leaves a Rogue Device path \u2014 without anomaly detection, an attacker spoofs a trusted device's identity to gain its access.",
      "tech": "NAC",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NAC-INTEG-02",
      "sentence": "A high business risk. Without automated containment, a flagged compromised device stays on the network during response.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 without automated containment, a flagged compromised device stays on the network during response.",
      "tech": "NAC",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NAC-AUTH-07",
      "sentence": "A medium business risk. Unsuppressed repeat-failure clients flood the auth service and can exhaust it, dropping legitimate authentications.",
      "cisoVoice": "Leaves a Availability path \u2014 unsuppressed repeat-failure clients flood the auth service and can exhaust it, dropping legitimate authentications.",
      "tech": "NAC",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-02",
      "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Policies/profiles are not configured to protect against TCP segmentation and other packet-based attacks. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-03",
      "sentence": "A High business risk. A flood of traffic takes critical services offline. This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Policies/profiles are not configured to protect against flood attacks (SYN, ICMP, UDP floods). ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-04",
      "sentence": "A High business risk. Without anti-spoofing, attackers forge source IP addresses to bypass filters and amplify attacks (ATT&CK T1498). This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Anti-spoofing is not enabled on all interfaces. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-11",
      "sentence": "A Medium business risk. A flood of traffic takes critical services offline. This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 A zone profile with SYN cookies is not configured on untrusted zones. ATT&CK Impact (T1499 Endpoint Denial of Service). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-12",
      "sentence": "A Medium business risk. A flood of traffic takes critical services offline. This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Zone-profile flood protection is not tuned. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-14",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Reconnaissance path \u2014 Reconnaissance protection is not enabled. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-15",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Specially crafted packets are not dropped. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-29",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 A firewall policy is not enforced to deny all traffic to/from Tor or malicious server IPs using ISDB. ATT&CK Command and Control (T1090.003 Multi-hop). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-01",
      "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 User credential submission to suspicious or unauthorised websites is not blocked or controlled. ATT&CK Initial Access (T1566 Phishing). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-36",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Traffic to threat-intelligence (known-malicious) IPs is not denied. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-VFW-10",
      "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Security profiles (IPS, AV, URL, etc.) are not applied per virtual firewall according to that instance's risk and licensing. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-01",
      "sentence": "A High business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 The DNS Filter profile is not applied to firewall policies. ATT&CK Command and Control (T1071.004 DNS). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-02",
      "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 DNS Filter logs are not configured to capture all DNS queries and responses. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-03",
      "sentence": "A High business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 DNS sinkholing is not enabled. ATT&CK Command and Control (T1071.004 DNS). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-04",
      "sentence": "A High business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 DNS policies are not configured (where licensed). ATT&CK Command and Control (T1071.004 DNS). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-05",
      "sentence": "A Critical business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Botnet C&C domain blocking is not enabled in the DNS Filter. ATT&CK Command and Control (T1071.004 DNS). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-01",
      "sentence": "A Critical business risk. Without a perimeter control, internal systems are reachable directly from the internet and are scanned and hit within minutes. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 Malware scanning implemented at the network perimeter to protect against viruses, malware and other threats \u2014 not in place. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-02",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The solution is not configured to scan office documents, PDFs, executables, scripts and HTML pages for malware. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-03",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The solution is not configured to scan compressed and encoded files for malware. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-04",
      "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The solution is not configured to block and remediate when malware is detected. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-06",
      "sentence": "A Critical business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The solution is not configured to block internal hosts beaconing to malicious domains/C2 servers by analysing DNS requests. ATT&CK Command and Control (T1071.004 DNS). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-05",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 Antivirus definition push updates are not configured. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-06",
      "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The Antivirus Security Profile is not applied to firewall policies. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-07",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The Outbreak Prevention Database is not enabled. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-08",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 AI/heuristic-based malware detection is not enabled. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-09",
      "sentence": "A Medium business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 Grayware detection is not enabled in the Antivirus profile. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-10",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware, Malware / Drive-by, Lateral Movement path \u2014 Compromised Host Quarantine is not enabled. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-11",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 Antivirus updates are not set to hourly. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-12",
      "sentence": "A Medium business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Ransomware, Malware / Drive-by, Lateral Movement path \u2014 AV profiles are not configured to reset-both on all decoders except IMAP/POP3. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-13",
      "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 A secure AV profile is not applied to all policies. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-14",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Malware / Drive-by path \u2014 Does Anti-spyware block the specified severity levels \u2014 not in place. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-15",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Malware / Drive-by path \u2014 A secure Anti-spyware profile is not applied to policies. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-16",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 Inline ML is not configured to reset-both except IMAP/POP3. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-17",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 Inline ML is not enabled for all file types. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-01",
      "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 The IPS Security Profile is not applied to firewall policies. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-02",
      "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 IPS profiles are not configured to block Critical, High and Medium severity protections. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-03",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 IPS profiles are not configured to parse network protocols and perform behavioural analysis to detect anomalous traffic or protocol-misuse exploitation. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-04",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 IPS profiles are not configured to detect malware attacks through signature matching and/or behavioural anomalies in traffic flows. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-05",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 IPS profiles are not configured to detect protocol tunnelling attacks. ATT&CK Command and Control (T1572 Protocol Tunneling). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-06",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 IPS profiles are not configured to block network flood and DDoS attacks. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-07",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 IPS profiles are not configured to block web application attacks. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-08",
      "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Detection of botnet connections is not enabled. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-09",
      "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Does the vulnerability profile block critical and high severity threats \u2014 not in place. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-10",
      "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 A secure vulnerability profile is not applied to policies. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-11",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Inline cloud analysis is not enabled in the vulnerability profile. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-12",
      "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 IPS profile actions are not set to block/reset (prevention) for the relevant severities, rather than alert/monitor only. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-13",
      "sentence": "A Medium business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 IPS signatures tuned to the environment, with false positives and exceptions documented and are not reviewed periodically. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-02",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 Web Filtering on the NGFW is not in use. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-03",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 High-risk application categories are not blocked in Application Control. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-04",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Applications running on non-default ports are not blocked. ATT&CK Command and Control (T1571 Non-Standard Port). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-05",
      "sentence": "A Low business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Logging is not enabled for all Application Control traffic. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-06",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 The Application Control profile is not applied to firewall policies. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-07",
      "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Application and threat updates are not configured daily or more frequently. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-08",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Application security policies are not configured for untrusted zones. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-10",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 PANW-DB URL filtering is not used. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-11",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 Enterprise-approved URL categories blocked or overridden as are not required. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-12",
      "sentence": "A Low business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 Logging is not enabled for all URL access. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-13",
      "sentence": "A Low business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 HTTP header logging is not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-14",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 A secure URL filtering profile is not applied to all policies. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-54",
      "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 A is not documented process established and followed to configure allowed/blocked website categories per the organisation's internet access/usage policy. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-15",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 The URL filtering solution is not configured to allow/block website categories per the organisation's internet access/usage policy. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-16",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Application-level filtering is not configured to allow/block/regulate specific social media, cloud or SaaS applications. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-17",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 Access to P2P and anonymizer domains is not restricted via URL category filtering. ATT&CK Command and Control (T1090 Proxy). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-18",
      "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by, Ransomware path \u2014 Access to malicious/virus/spyware/trojan-hosting domains is not restricted via URL category filtering. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-19",
      "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Access to phishing/credential-stealing websites is not blocked via URL category filtering. ATT&CK Initial Access (T1566 Phishing). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-20",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Access to dynamic DNS providers and DGA-generated domains is not restricted via URL category filtering. ATT&CK Command and Control (T1568 Dynamic Resolution). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-21",
      "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Access to external C2 servers is not restricted via URL category filtering. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-22",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Access to newly registered websites/domains is not restricted via URL category filtering. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-23",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 The solution is not configured to scan the content of websites accessed by users for viruses/malware. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-24",
      "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 The solution is not configured to scan files downloaded from the internet for viruses/malware. ATT&CK Execution (T1204.002 User Execution: Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-25",
      "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by, Ransomware path \u2014 The solution configured to scan high-risk file types (batch, java class, .hlp, .lnk, is not encrypted rar/zip, multi-encoded, .hta, PE/binaries) downloaded from the internet. ATT&CK Execution (T1204.002 User Execution: Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-55",
      "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 No documented process to control and regulate access to third-party email and social media sites in place. ATT&CK Initial Access (T1566 Phishing). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-56",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 No documented process to control and regulate access to remote-access tools (TeamViewer, AnyDesk, AmmyAdmin, etc.) in place. ATT&CK Command and Control (T1219 Remote Access Tools). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-57",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Phishing / Credential Theft path \u2014 No documented process to control and regulate access to file-hosting services (Google Drive, OneDrive, Dropbox, Box, etc.) in place. ATT&CK Exfiltration (T1567.002 Exfiltration Over Web Service: Exfiltration to Cloud Storage). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-28",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 Auto-update is not configured so category filters and signatures update when released by the OEM or periodically. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-29",
      "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 The solution integrated with Active Directory to authenticate users and apply filtering policies by OU/group/user \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-30",
      "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 Unknown or uncategorized URLs blocked or alerted by default (rather than are not allowed. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-31",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Unidentified applications (e.g. unknown-tcp / unknown-udp) are not blocked or controlled by default. ATT&CK Command and Control (T1071 Application Layer Protocol). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-32",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by, Ransomware path \u2014 Malicious and high-risk URL categories are not set to block rather than alert/monitor only. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-33",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by path \u2014 URL/category filtering applied (via SNI or server certificate) to HTTPS sessions that are not is not decrypted. ATT&CK Initial Access (T1189 Drive-by Compromise). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DLP-01",
      "sentence": "A Critical business risk. Sensitive data leaves the organisation unnoticed (ATT&CK T1048). This has been exploited in the real world \u2014 The MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Data Exfiltration path \u2014 No configured DLP controls on the NGFW in place. ATT&CK Exfiltration (T1048 Exfiltration Over Alternative Protocol). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DLP-02",
      "sentence": "A High business risk. Sensitive data leaves the organisation unnoticed (ATT&CK T1048). This has been exploited in the real world \u2014 The MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Data Exfiltration path \u2014 An alert is not configured for credit card or SSN threshold violations. ATT&CK Exfiltration (T1048 Exfiltration Over Alternative Protocol). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DLP-03",
      "sentence": "A Critical business risk. Sensitive data leaves the organisation unnoticed (ATT&CK T1048). This has been exploited in the real world \u2014 The MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Data Exfiltration path \u2014 A secure data filtering profile is not applied to policies. ATT&CK Exfiltration (T1048 Exfiltration Over Alternative Protocol). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-13",
      "sentence": "A High business risk. Without inline cloud analysis on the WildFire/malware path, novel or evasive files are delivered to users before the cloud sandbox verdict returns, letting zero-day malware reach the endpoint. Signature engines alone miss these unknown files. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 real-time cloud sandboxing is not enforced on the malware path. ATT&CK Execution (T1204.002 User Execution: Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-18",
      "sentence": "A High business risk. Without Content Disarm and Reconstruction, weaponised macros, scripts and embedded objects can pass through in otherwise-clean-looking documents that signature AV misses. Users then open files that execute attacker code. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 active content is not stripped from documents crossing the firewall. ATT&CK Execution (T1204.002 User Execution: Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-07",
      "sentence": "A High business risk. Without DNS spoofing/cache-poisoning protection, attackers can inject forged DNS responses that redirect users to malicious sites. Poisoned resolution can funnel users to phishing or malware infrastructure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 forged DNS replies are not dropped by the firewall. ATT&CK Credential Access (T1557.001 Adversary-in-the-Middle: Name Resolution Poisoning). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-59",
      "sentence": "A High business risk. Unrestricted IP fragmentation lets attackers split malicious payloads to evade deep inspection and mount fragment-based resource-exhaustion attacks. Evaded payloads and fragment floods threaten both breach and availability. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, DDoS / Availability path \u2014 IP fragmentation is unrestricted. ATT&CK Impact (T1499 Endpoint Denial of Service). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-34",
      "sentence": "A High business risk. If WAF/reverse-proxy protection is not enabled on published web servers, application-layer attacks such as injection, XSS and path traversal reach the servers unfiltered. A breached web server can become a foothold for exfiltration. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 published web servers are unshielded by a WAF. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-19",
      "sentence": "A Critical business risk. Without email protection on inspected SMTP traffic, spam, malware and zero-day attachments pass to and from mailboxes uninspected, enabling phishing and malware delivery. Email is the primary route for ransomware and credential theft. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 inspected SMTP traffic is not fully protected. ATT&CK Initial Access (T1566 Phishing). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-60",
      "sentence": "A High business risk. Relying only on vendor feeds means emerging or sector-specific indicators of compromise are not blocked until the vendor catches up. That lag leaves a window for known-bad infrastructure to reach the estate. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 only vendor feeds are enforced, so custom and emerging IoCs go unblocked. ATT&CK NA (\u2014). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-62",
      "sentence": "A Medium business risk. Without Packet Buffer Protection, a single-source or single-session flood can exhaust the firewall's packet buffers and degrade or drop traffic for all users. One abusive session can stall the whole estate. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Packet Buffer Protection is disabled. ATT&CK Impact (T1499 Endpoint Denial of Service). Kill-chain: Actions on Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-63",
      "sentence": "A Medium business risk. Without per-resource DoS policies, a flood aimed at one critical server can exhaust shared zone limits and take down multiple services at once. A single target then drags down everything sharing the zone. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 only aggregate zone protection is configured, with no dedicated per-server limits. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: Actions on Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-AM-20",
      "sentence": "A Critical business risk. Without a File Blocking profile, high-risk file types like PE executables, encrypted archives and .hta/.vbe scripts are delivered to users whenever malware scanning returns no verdict, opening a direct route for malware, ransomware and credential-theft payloads. This removes a key delivery-stage barrier at the internet edge. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 no File Blocking profile denies high-risk file types by type. ATT&CK Execution (T1204.002 User Execution: Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-IPS-14",
      "sentence": "A Critical business risk. Without a defined staging policy for newly downloaded IPS protections, new signatures either auto-activate and risk false-positive outages or sit inactive, leaving public-facing services unprotected against fresh exploits. At the internet edge this can leave a window of unblocked exploitation. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 there is no policy for staging new IPS protections. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-66",
      "sentence": "A High business risk. Without Aggressive Aging, a surge in the connection table or memory - including during DoS - can exhaust the gateway's resources and force it to drop legitimate traffic. This threatens gateway stability and availability under load. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 Aggressive Aging is disabled, so the gateway does not shed connections under load. ATT&CK Impact (T1499 Endpoint Denial of Service). Kill-chain: Actions on Objectives.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-POL-69",
      "sentence": "A Low business risk. Without threat detection and automatic shunning, hosts scanning or probing the device can map the environment unimpeded before launching attacks. This is an early-stage reconnaissance gap. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 threat detection and automatic shunning are not enabled. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-NGFW-DNS-09",
      "sentence": "A Critical business risk. Without DNS Rebinding protection, attacker-controlled JavaScript in a browser can abuse DNS rebinding to bypass the same-origin policy and reach internal hosts. At the internet edge this opens a browser-based pivot into the internal network. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 DNS Rebinding Attack Prevention is not enabled to log and drop malicious replies. ATT&CK Command and Control (T1071.004 Application Layer Protocol: DNS). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-CP-02",
      "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a DoS / Availability path - Control-Plane Policing (CoPP) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-CP-03",
      "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Spoofing path - uRPF anti-spoofing \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-CP-04",
      "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Routing Attack path - BGP max-prefix / TTL-security \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-01",
      "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path - Port security (MAC limit) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-02",
      "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Spoofing path - DHCP snooping \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-03",
      "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Spoofing path - Dynamic ARP Inspection \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-04",
      "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a DoS / Availability path - BPDU guard / root guard \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-06",
      "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a VLAN Hopping path - Native-VLAN / DTP / trunk pruning \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-07",
      "sentence": "A low business risk. Broadcast and multicast storms saturate the switch fabric and take the segment offline. This has been seen in the real world - Layer-2 loops and storms have repeatedly caused campus-wide outages where storm control was absent. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a DoS / Availability path - Storm control \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-NAC-04",
      "sentence": "A high business risk. Without group-based (SGT) policy, east-west traffic between endpoints is unrestricted, enabling lateral movement.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 without group-based (SGT) policy, east-west traffic between endpoints is unrestricted, enabling lateral movement.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-CP-06",
      "sentence": "A high business risk. Without RPKI origin validation, a hijacked or leaked BGP prefix can blackhole or intercept traffic.",
      "cisoVoice": "Leaves a Routing Attack path \u2014 without RPKI origin validation, a hijacked or leaked BGP prefix can blackhole or intercept traffic.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-SDN-03",
      "sentence": "A high business risk. An unsecured VXLAN/EVPN control plane lets an attacker inject routes or cross tenant boundaries.",
      "cisoVoice": "Leaves a Routing Attack path \u2014 an unsecured VXLAN/EVPN control plane lets an attacker inject routes or cross tenant boundaries.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-08",
      "sentence": "A high business risk. Leaving this control unaddressed weakens the network infrastructure and widens exposure.",
      "cisoVoice": "Leaves a Spoofing path \u2014 leaving this control unaddressed weakens the network infrastructure and widens exposure.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-CP-09",
      "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Spoofing path - Infrastructure / edge ingress ACL \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-L2-09",
      "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Spoofing path - IP Source Guard \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-RTSW-CP-10",
      "sentence": "A medium business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Routing Attack path - Multicast hardening (IGMP/MLD snooping, PIM controls) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-01",
      "sentence": "A high business risk. Local internet breakout without inspection sends branch traffic straight to the internet unprotected.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 local internet breakout without inspection sends branch traffic straight to the internet unprotected.",
      "tech": "SDWAN",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-02",
      "sentence": "A medium business risk. Without DNS filtering at breakout, branch hosts reach malware and C2 domains directly.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 without DNS filtering at breakout, branch hosts reach malware and C2 domains directly.",
      "tech": "SDWAN",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-03",
      "sentence": "A high business risk. Unsecured cloud on-ramps become an uninspected data-exfiltration and entry path.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 unsecured cloud on-ramps become an uninspected data-exfiltration and entry path.",
      "tech": "SDWAN",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-05",
      "sentence": "A high business risk. Without TLS/SSL decryption, threats hidden inside encrypted sessions pass the on-box engines uninspected.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Without TLS/SSL decryption, threats hidden inside encrypted sessions pass the on-box engines uninspected.",
      "tech": "SDWAN",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-06",
      "sentence": "A high business risk. Without file-reputation and sandboxing, malware in transiting files reaches branch hosts undetected.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Without file-reputation and sandboxing, malware in transiting files reaches branch hosts undetected.",
      "tech": "SDWAN",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-07",
      "sentence": "A medium business risk. Without URL filtering, branch users reach malicious or risky web destinations that DNS filtering misses.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Without URL filtering, branch users reach malicious or risky web destinations that DNS filtering misses.",
      "tech": "SDWAN",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-01",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Acceptable-use enforcement \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-02",
      "sentence": "A low business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Category policy process \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-03",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Block malicious domains \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-04",
      "sentence": "A critical business risk. Employees submit corporate logins to fake pages, handing attackers an easy way in. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested employee credentials through look-alike login sites across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Block phishing sites \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-05",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Block P2P / anonymizers \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-06",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Block dynamic-DNS / DGA \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-07",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Block C2 domains \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-08",
      "sentence": "A medium business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Block newly-registered domains \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-09",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Block unknown / uncategorized \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-10",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 HTTPS SNI filtering \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-11",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Malicious set to block, not alert \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-12",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 URL profile applied to all policies \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-01",
      "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Social / SaaS app filtering \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-02",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Block high-risk apps \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-03",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Control remote-access tools \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-04",
      "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Control file-hosting services \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-05",
      "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Control personal webmail \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-06",
      "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Block unknown applications \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-07",
      "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Block apps on non-default ports \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-08",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 App-Control profile applied to all \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-CRED-01",
      "sentence": "A high business risk. Employees submit corporate logins to fake pages, handing attackers an easy way in. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested employee credentials through look-alike login sites across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Block credential submission (sites) \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-CRED-02",
      "sentence": "A high business risk. Employees submit corporate logins to fake pages, handing attackers an easy way in. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested employee credentials through look-alike login sites across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Block credential submission (apps) \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-13",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Enable DNS-layer filtering \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-14",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Block DNS-over-HTTPS services \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-15",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Block DNS tunnelling \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-16",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Restrict outbound DNS to approved resolvers \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-09",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Block QUIC (UDP/443, HTTP/3) \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-17",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Enforce SafeSearch on search engines \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-18",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Block domain fronting \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-URL-19",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Categorize embedded/translation-proxied sites \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-10",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Set default-deny outbound \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-APP-11",
      "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path \u2014 Restrict outbound SSH/RDP \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-MAL-01",
      "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Scan downloads inline for malware \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-MAL-02",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Sandbox unknown files \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-SWG-FTC-01",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Enforce file-type control \u2014 not in place.",
      "tech": "SWG",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-WL-WIPS-01",
      "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 WIPS configured \u2014 not in place.",
      "tech": "Wireless",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-WL-WIPS-02",
      "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 Rogue / evil-twin detection \u2014 not in place.",
      "tech": "Wireless",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-WL-WIPS-03",
      "sentence": "A low business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Reconnaissance path \u2014 Suppress SSID broadcast \u2014 not in place.",
      "tech": "Wireless",
      "category": "Threat Prevention & Detection"
    },
    {
      "controlId": "CyQ-WL-IOT-01",
      "sentence": "A high business risk. Unsegmented IoT devices are weakly secured and give an attacker a foothold that reaches corporate systems.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 unsegmented IoT devices are weakly secured and give an attacker a foothold that reaches corporate systems.",
      "tech": "Wireless",
      "category": "Threat Prevention & Detection"
    }
  ],
  "Traffic Inspection": [
    {
      "controlId": "CyQ-AM-SEC-09",
      "sentence": "A high business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Sandbox detonation \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-AM-SSL-01",
      "sentence": "A high business risk. Malware hides inside encrypted web and file transfers and passes uninspected when TLS isn't decrypted upstream. This has been seen in the real world \u2014 attackers increasingly deliver malware over HTTPS specifically to evade appliances that do not inspect encrypted traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 TLS decryption (dependency) \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-IPS-SSL-01",
      "sentence": "A high business risk. Threats hide inside encrypted traffic and pass uninspected when TLS isn't decrypted. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path (T1573) \u2014 SSL/TLS traffic is not decrypted for inspection.",
      "tech": "IPS",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-IPS-SSL-02",
      "sentence": "A high business risk. Threats hide inside encrypted traffic and pass uninspected when TLS isn't decrypted. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path (T1573) \u2014 Deprecated SSL/TLS versions (SSLv3, TLS 1.0/1.1) are not blocked",
      "tech": "IPS",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-01",
      "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, C2 / Botnet, Phishing / Credential Theft path \u2014 SSL forward proxy (outbound decryption) is not configured on the firewall. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-02",
      "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, C2 / Botnet, Phishing / Credential Theft path \u2014 SSL inbound inspection is not enabled for untrusted traffic. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-03",
      "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The decryption certificate trusted by client systems \u2014 not in place. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-04",
      "sentence": "A Medium business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, C2 / Botnet, Phishing / Credential Theft path \u2014 Decryption exclusions are not configured for sensitive categories (e.g. banking, healthcare) for privacy/compliance. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-05",
      "sentence": "A Medium business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Bypass handling is not configured for certificate-pinned or unsupported applications so inspection doesn't break them. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-01",
      "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware, Phishing / Credential Theft path \u2014 The solution is not configured to detonate internet-downloaded files in a sandbox before releasing them to users. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-02",
      "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 The Sandbox feature on the NGFW is not in use. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-03",
      "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 Inline scanning with FortiGuard Sandbox is not enabled. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-04",
      "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 WildFire file size upload limits maximised \u2014 not in place. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-05",
      "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 The WildFire analysis profile is not applied to all policies. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-06",
      "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 Decrypted content is not forwarded to WildFire for analysis. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-07",
      "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 All WildFire session information is not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-08",
      "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 WildFire malicious-file alerts are not enabled. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-09",
      "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 WildFire updates are not set to real-time. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-10",
      "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 The appropriate WildFire public cloud region selected \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-11",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 Cloud inline categorization is not enabled. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SBX-12",
      "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Ransomware path \u2014 Inline cloud analysis is not enabled in the Anti-spyware profile. ATT&CK Execution (T1204.002 Malicious File). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-09",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a C2 / Botnet, Data Exfiltration path \u2014 Decryption performed for high-risk applications to inspect malicious traffic inside is not encrypted (TLS) packets. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-WEB-27",
      "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Malware / Drive-by, Ransomware path \u2014 Decryption performed for high-risk and malicious category websites to inspect is not encrypted (TLS) traffic. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-VPN-13",
      "sentence": "A High business risk. If decrypted VPN traffic bypasses interface access rules, remote and partner sites are implicitly fully trusted and can reach internal resources without policy inspection. One compromised partner then has an open path inside. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, C2 / Botnet, Phishing / Credential Theft path \u2014 VPN-terminated traffic skips firewall rules. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-07",
      "sentence": "A High business risk. If HTTPS inspection does not validate destination server certificates, sessions to sites with untrusted, expired or revoked certificates are allowed, enabling man-in-the-middle interception and server impersonation. This weakens a core control over encrypted traffic at the internet edge. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, C2 / Botnet, Phishing / Credential Theft path \u2014 HTTPS inspection does not enforce server-certificate validity. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Command & Control.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-POL-68",
      "sentence": "A Medium business risk. Without TCP initial sequence number randomization, attackers can predict sequence numbers and hijack established TCP sessions traversing the firewall. This exposes transit sessions to hijacking. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Reconnaissance / Scanning path \u2014 TCP ISN randomization is not enabled for transit connections. ATT&CK Lateral Movement (T1563 Remote Service Session Hijacking). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    },
    {
      "controlId": "CyQ-NGFW-SSL-08",
      "sentence": "Without certificate and cipher policy enforced at the handshake, sessions using weak/export ciphers or self-signed/untrusted certificates are allowed even where full decryption is not performed. This leaves risky TLS sessions unchecked.",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 SSL Control is not enforcing cipher and certificate policy at the handshake. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Traffic Inspection"
    }
  ],
  "Process & Governance": [
    {
      "controlId": "CyQ-AM-PROC-01",
      "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Change management \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-AM-PROC-02",
      "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a malware path \u2014 False-positive process \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-AM-PROC-03",
      "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a malware path \u2014 Review cadence \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-AM-PROC-06",
      "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a malware path \u2014 Owner & review cadence \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-IPS-PROC-01",
      "sentence": "A medium business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 There is no documented IPS signature-review process.",
      "tech": "IPS",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-IPS-PROC-02",
      "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 No change-impact assessment is done before IPS changes.",
      "tech": "IPS",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-IPS-PROC-03",
      "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 There is no false-positive management process.",
      "tech": "IPS",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-IPS-PROC-06",
      "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 There is no named owner or review cadence for IPS policy.",
      "tech": "IPS",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-IPS-PROC-07",
      "sentence": "A medium business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 No regular network/host discovery scanning builds an asset profile for rule tuning",
      "tech": "IPS",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-MSEG-PROC-01",
      "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Change mgmt + impact assessment \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-MSEG-PROC-02",
      "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a lateral-movement path - Policy review cadence \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-MSEG-PROC-03",
      "sentence": "A high business risk. Without resilient backup and recovery of the policy engine, an outage or attack on the controller drops enforcement and leaves workloads exposed. This has been seen in the real world - NotPetya destroyed Maersk's systems, which recovered only because one domain-controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a lateral-movement path - Config backup \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-MSEG-PROC-04",
      "sentence": "A high business risk. Without resilient backup and recovery of the policy engine, an outage or attack on the controller drops enforcement and leaves workloads exposed. This has been seen in the real world - NotPetya destroyed Maersk's systems, which recovered only because one domain-controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a lateral-movement path - Restore test \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-MSEG-PROC-05",
      "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a lateral-movement path - Owner & review cadence \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NAC-POLICY-03",
      "sentence": "A low business risk. Stale, over-broad NAC rules accumulate and quietly widen who can reach what.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 stale, over-broad NAC rules accumulate and quietly widen who can reach what.",
      "tech": "NAC",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NAC-PROC-01",
      "sentence": "A low business risk. Unmanaged NAC policy changes cause outages or silently open access.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 unmanaged NAC policy changes cause outages or silently open access.",
      "tech": "NAC",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NAC-PROC-03",
      "sentence": "A low business risk. With no owner or cadence, NAC policy drifts out of a known-good, least-privilege state.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 with no owner or cadence, NAC policy drifts out of a known-good, least-privilege state.",
      "tech": "NAC",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NAC-ACC-07",
      "sentence": "A medium business risk. Dormant internal accounts stay valid and unwatched, giving attackers standing credentials to abuse.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 dormant internal accounts stay valid and unwatched, giving attackers standing credentials to abuse.",
      "tech": "NAC",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-37",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A change management and security impact assessment is not conducted before provisioning or modifying rules on the NGFWs. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-38",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The business purpose is not captured for each rule change. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-39",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The duration (time period) is not captured for new/modified rules. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-40",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The potential risks of the new/modified rule are not assessed. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-41",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Do changes go through proper approvals \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-42",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Changes are not documented as per policy requirements. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-43",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The change ID and a brief of the requirement is not captured against the rule. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-44",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 No risk assessment process in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-45",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Overly-provisioned access rules are not identified. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-46",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 An action plan documented and is not assigned to remediate risks and compliance exceptions found. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-47",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Exceptions are not documented. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-48",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 No periodic process in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-49",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Covered (shadowed) rules that are effectively useless are not deleted. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-50",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Similar rules are not consolidated into a single rule. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-51",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Overly permissive rules are not identified by analysing actual usage against NGFW logs. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-52",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Expired and unused rules and objects deleted or are not disabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-POL-53",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Disabled, time-inactive and unused rules are not identified as candidates for removal. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-SYS-19",
      "sentence": "A Medium business risk. If retired firewalls are not sanitised, their stored configs, keys and credentials can be recovered from disposed or returned hardware. Recovered secrets can compromise systems long after decommissioning. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 retired firewalls are not securely wiped. ATT&CK Credential Access (T1552 Unsecured Credentials). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-SYS-20",
      "sentence": "If content and signature updates are pushed immediately to every device without staging, a bad signature can abruptly change policy enforcement and trigger outages or silent bypasses before anyone validates it.",
      "cisoVoice": "Leaves a NA path \u2014 content and App-ID updates are not staggered or threshold-gated before affecting enforcement. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-NGFW-SYS-23",
      "sentence": "A Low business risk. Without a certified compliance mode (Common Criteria or UCAPL), the device may run with weaker default crypto, authentication and audit settings than its validated hardened baseline. This is a baseline-assurance gap rather than a direct breach. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 the firewall is not in a certified compliance mode enforcing the hardened baseline. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SDWAN-PROC-01",
      "sentence": "A low business risk. Unmanaged fabric changes cause outages or silently open the WAN.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 unmanaged fabric changes cause outages or silently open the WAN.",
      "tech": "SDWAN",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SDWAN-PROC-04",
      "sentence": "A low business risk. With no owner or cadence, the fabric drifts out of a known-good, secure state.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 with no owner or cadence, the fabric drifts out of a known-good, secure state.",
      "tech": "SDWAN",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SWG-PROC-01",
      "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Change management \u2014 not in place.",
      "tech": "SWG",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SWG-PROC-02",
      "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 FP / recategorisation process \u2014 not in place.",
      "tech": "SWG",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SWG-PROC-05",
      "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Owner & review cadence \u2014 not in place.",
      "tech": "SWG",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SWG-ACC-11",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin account review \u2014 not in place.",
      "tech": "SWG",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SWG-ACC-12",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Dormant account review \u2014 not in place.",
      "tech": "SWG",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-SWG-PROC-06",
      "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 TLS-inspection bypass review \u2014 not in place.",
      "tech": "SWG",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-VPN-PROC-01",
      "sentence": "A low business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Change management \u2014 not in place.",
      "tech": "VPN",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-VPN-PROC-04",
      "sentence": "A low business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Owner & review cadence \u2014 not in place.",
      "tech": "VPN",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-VPN-PROC-05",
      "sentence": "A medium business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Vendor advisory subscription \u2014 not in place.",
      "tech": "VPN",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-WL-ARCH-01",
      "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 WLAN architecture diagram \u2014 not in place.",
      "tech": "Wireless",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-WL-ARCH-02",
      "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Diagram review cadence \u2014 not in place.",
      "tech": "Wireless",
      "category": "Process & Governance"
    },
    {
      "controlId": "CyQ-WL-ARCH-08",
      "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 WLAN penetration testing \u2014 not in place.",
      "tech": "Wireless",
      "category": "Process & Governance"
    }
  ],
  "Access & Identity": [
    {
      "controlId": "CyQ-AM-ACC-01",
      "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Role-based access \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-AM-ACC-02",
      "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 MFA for admins \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-AM-ACC-03",
      "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Out-of-band management \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-AM-ACC-04",
      "sentence": "A low business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Named admin accounts \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-AM-ACC-05",
      "sentence": "A high business risk. Physical access to the appliance lets an intruder console, serial-reset or power-cycle the device and bypass every logical control that protects it. This has been seen in the real world \u2014 physical-access and insider attacks have reset or cloned security appliances that RBAC and MFA alone could not stop. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Physical access control \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-01",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Admin access is not restricted by role-based access control.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-02",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 MFA is not enforced for IPS admin logins.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-03",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 The IPS is not managed via a dedicated/out-of-band interface.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-04",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Shared admin logins are used instead of named accounts.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-05",
      "sentence": "A high business risk. Cleartext management protocols and unhardened services hand attackers the device. This has been exploited in the real world \u2014 the Mirai botnet hijacked devices left on open management protocols with default credentials. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Insecure management protocols (Telnet/HTTP) are still enabled.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-06",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 No idle-session timeout is enforced for admins.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-07",
      "sentence": "A medium business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 No strong password policy is enforced for local admins.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-08",
      "sentence": "A high business risk. Cleartext management protocols and unhardened services hand attackers the device. This has been exploited in the real world \u2014 the Mirai botnet hijacked devices left on open management protocols with default credentials. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 SNMP is not disabled or restricted to v3.",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-09",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 The built-in default administrator account is still in day-to-day use",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-10",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Admin authentication relies only on local accounts, not a centralized source",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-11",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Interactive admin logins are reused for API / automation access",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-12",
      "sentence": "A high business risk. Cleartext management protocols and unhardened services hand attackers the device. This has been exploited in the real world \u2014 the Mirai botnet hijacked devices left on open management protocols with default credentials. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Directory/auth traffic (LDAP, AD, RADIUS) is sent in clear text",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-13",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Management access (HTTPS/SSH) is not restricted to authorized source IPs",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-14",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 Direct OS/Linux (expert-mode) shell access is not disabled or restricted",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-IPS-ACC-15",
      "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves an admin-takeover path (T1078) \u2014 No login banner warns against unauthorized access on management/CLI",
      "tech": "IPS",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-MSEG-IDN-01",
      "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Identity / tag-based policy \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-MSEG-IDN-02",
      "sentence": "A medium business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Dynamic segment membership \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-MSEG-MGMT-01",
      "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Restrict vCenter / hypervisor access \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-MSEG-MGMT-02",
      "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Controller RBAC / hardening \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-MSEG-MGMT-03",
      "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Admin MFA \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-MSEG-IDN-03",
      "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - User / device identity context \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-AUTH-01",
      "sentence": "A high business risk. Without 802.1X, any device plugging in gets network access with no identity check.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 without 802.1X, any device plugging in gets network access with no identity check.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-AUTH-02",
      "sentence": "A high business risk. Password-based EAP exposes credentials to cracking and relay; EAP-TLS removes the shared-secret weakness.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 password-based EAP exposes credentials to cracking and relay; EAP-TLS removes the shared-secret weakness.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-AUTH-03",
      "sentence": "A high business risk. An open MAB fallback lets an attacker spoof a known MAC and skip authentication entirely.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 an open MAB fallback lets an attacker spoof a known MAC and skip authentication entirely.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-AUTH-05",
      "sentence": "A medium business risk. Without a central identity source, access can't be tied to real users or revoked centrally.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 without a central identity source, access can't be tied to real users or revoked centrally.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-POSTURE-01",
      "sentence": "A high business risk. Without posture checks, an infected or non-compliant device connects straight into the network.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 without posture checks, an infected or non-compliant device connects straight into the network.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-POSTURE-02",
      "sentence": "A medium business risk. A single local agent is easily bypassed; authoritative MDM/EDR compliance is harder to spoof.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 a single local agent is easily bypassed; authoritative MDM/EDR compliance is harder to spoof.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-POSTURE-04",
      "sentence": "A low business risk. A device compliant at connect can drift or be compromised mid-session without re-checks.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 a device compliant at connect can drift or be compromised mid-session without re-checks.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-GUEST-01",
      "sentence": "A medium business risk. Unmanaged guest access (shared static password, no isolation) becomes an open door to the LAN.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 unmanaged guest access (shared static password, no isolation) becomes an open door to the LAN.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-GUEST-02",
      "sentence": "A medium business risk. Manual BYOD with shared keys can't be revoked per device and spreads uncontrolled access.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 manual BYOD with shared keys can't be revoked per device and spreads uncontrolled access.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-GUEST-03",
      "sentence": "A low business risk. Credentials that never expire or can't be revoked leave standing access after a user leaves.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 credentials that never expire or can't be revoked leave standing access after a user leaves.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-INTEG-01",
      "sentence": "A low business risk. Without context sharing, identity/posture context is siloed and other tools can't act on it.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 without context sharing, identity/posture context is siloed and other tools can't act on it.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-CERT-01",
      "sentence": "A medium business risk. Unmanaged NAC PKI leaves expired or un-revocable certs that break auth or stay trusted after compromise.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 unmanaged NAC PKI leaves expired or un-revocable certs that break auth or stay trusted after compromise.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-CERT-02",
      "sentence": "A high business risk. Without client validation of the server cert, an evil-twin harvests credentials by impersonating the NAC.",
      "cisoVoice": "Leaves a Rogue Device path \u2014 without client validation of the server cert, an evil-twin harvests credentials by impersonating the NAC.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-ACC-01",
      "sentence": "A high business risk. A stolen NAC admin credential without MFA lets an attacker rewrite every access policy.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a stolen NAC admin credential without MFA lets an attacker rewrite every access policy.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-ACC-02",
      "sentence": "A high business risk. Over-broad or shared super-admin use lets any operator alter the whole access policy unaccountably.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 over-broad or shared super-admin use lets any operator alter the whole access policy unaccountably.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-ACC-03",
      "sentence": "A high business risk. Default or shared NAC admin accounts remove accountability and are the first tried.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 default or shared NAC admin accounts remove accountability and are the first tried.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-ACC-04",
      "sentence": "A low business risk. Local-only admin accounts with weak passwords are brute-forceable and unmanaged.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 local-only admin accounts with weak passwords are brute-forceable and unmanaged.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-ACC-05",
      "sentence": "A medium business risk. An unattended, still-authenticated admin console lets anyone at the keyboard rewrite every access policy.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 an unattended, still-authenticated admin console lets anyone at the keyboard rewrite every access policy.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-AUTH-06",
      "sentence": "A low business risk. Disclosing valid usernames on failure hands an attacker a confirmed account list for credential attacks.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 disclosing valid usernames on failure hands an attacker a confirmed account list for credential attacks.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-ACC-08",
      "sentence": "A medium business risk. Without lockout, admin and internal accounts can be brute-forced with unlimited guesses.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 without lockout, admin and internal accounts can be brute-forced with unlimited guesses.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NAC-CERT-03",
      "sentence": "A high business risk. A shared wildcard key means one node compromise exposes every NAC node's identity.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 a shared wildcard key means one node compromise exposes every NAC node's identity.",
      "tech": "NAC",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-03",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 IPv6 is not disabled if it's not in use. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-04",
      "sentence": "A Low business risk. If Telnet (or HTTP) is left open for management, admin passwords travel in clear text and anyone on the path can capture them and take over the device \u2014 these legacy protocols have no encryption or integrity protection (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 Telnet is not disabled as a General Best Practice. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-05",
      "sentence": "A Low business risk. If Telnet (or HTTP) is left open for management, admin passwords travel in clear text and anyone on the path can capture them and take over the device \u2014 these legacy protocols have no encryption or integrity protection (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 HTTP and Telnet are not disabled on the management interface. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-06",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 DHCP server/client functionality turned off \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-07",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 CLI session timeout is not set to 10 minutes or less. ATT&CK Credential Access (T1539 Steal Web Session Cookie). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-08",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Web GUI timeout is not set to 10 minutes or less. ATT&CK Credential Access (T1539 Steal Web Session Cookie). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-01",
      "sentence": "A High business risk. Without MFA, a single stolen or phished password is enough to log in as an administrator. This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Client authentication secured (e.g., MFA or cert-based) \u2014 not in place. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-02",
      "sentence": "A High business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The password policy is not enabled. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-03",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The minimum password length is not set in line with the organisation's requirement. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-04",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The minimum password length is not set to 12 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-05",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The minimum password length is not set to 12 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-06",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Minimum password complexity is not enabled. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-07",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The minimum number of uppercase characters is not set to 1 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-08",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The minimum number of lowercase characters is not set to 1 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-09",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The minimum number of numeric characters is not set to 1 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-10",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The minimum number of special characters is not set to 1 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-11",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Password complexity is not set to require at least 3 character types. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-12",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 'Disallow Palindromes' is not enabled. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-13",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 No password expiry/retirement policy in place. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-14",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The password change period is not set to 90 days or less. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-15",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The password expiration warning is not set to 7 days. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-16",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 No password reuse policy in place. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-17",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 A new password differ from the previous one by 3 or more characters \u2014 not enforced. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-18",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Password reuse prevented for the last 24 passwords \u2014 not in place. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-19",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Password reuse history is not set to 12 or more. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-20",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Account lockout is not enabled after failed login attempts. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-21",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The maximum number of failed login attempts is not set to 5 or fewer. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-22",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The lockout timer is not set to 300 seconds or more. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-23",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Lockout after password expiration is not enabled (set to 1). ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-24",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Inactivity lockout is not set to 30 days. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-09",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Idle session timeout is not set to 10 minutes or less. ATT&CK Credential Access (T1539 Steal Web Session Cookie). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-25",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Password profiles configured and are not applied to all accounts. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-26",
      "sentence": "A Medium business risk. Over-privileged admin accounts mean one compromised login controls the entire firewall. This has been exploited in the real world \u2014 Scattered Spider abused valid, over-privileged accounts to breach MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 'deny access to unused accounts' is not enabled. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-27",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 'force password change at first login' is not enabled. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-10",
      "sentence": "A Low business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Does the management GUI use a secure TLS version (1.2 or higher) \u2014 not in place. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-11",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 No restricted admin access to only specific administrator IP addresses in place. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-12",
      "sentence": "A Low business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 All login accounts are not restricted to specific trusted host IPs. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-28",
      "sentence": "A High business risk. A default or built-in account is publicly documented, so an attacker can log straight in and take full control. This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Has the default admin password been changed to a secure value \u2014 not in place. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-29",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 RADIUS or TACACS+ is not configured for authentication. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-30",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 NGFWs integrated with TACACS+, LDAP, or Active Directory to manage admin account lifecycle \u2014 not in place. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-31",
      "sentence": "A Low business risk. Over-privileged admin accounts mean one compromised login controls the entire firewall. This has been exploited in the real world \u2014 Scattered Spider abused valid, over-privileged accounts to breach MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Named (individual) admin accounts are not used for NGFW management. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-32",
      "sentence": "A Low business risk. Over-privileged admin accounts mean one compromised login controls the entire firewall. This has been exploited in the real world \u2014 Scattered Spider abused valid, over-privileged accounts to breach MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Different admin roles are not configured with varying permissions to control privileges. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-13",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Idle timeout is not configured for management sessions. ATT&CK Credential Access (T1539 Steal Web Session Cookie). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-14",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 No dedicated management interface for administrative tasks in place. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-15",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 A valid certificate is not installed for the browser-based admin interface. ATT&CK Credential Access (T1557 Adversary-in-the-Middle). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-16",
      "sentence": "A Low business risk. A default or built-in account is publicly documented, so an attacker can log straight in and take full control. This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Default admin ports changed \u2014 not in place. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-17",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 All management-related services are not disabled on the WAN port. ATT&CK Initial Access (T1133 External Remote Services). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-18",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Reconnaissance path \u2014 Unused interfaces are not disabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-33",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 WMI probing is not disabled. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-34",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 User-ID is not enabled only on trusted interfaces. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-35",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 Include/exclude networks are not used for User-ID. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-36",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 User-ID agent does not have minimal permissions. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-37",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 User-ID service account does not have no interactive logon. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-38",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 Remote access is not disabled for the User-ID service account. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-39",
      "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Lateral Movement path \u2014 User-ID traffic is not restricted from untrusted zones. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-VPN-02",
      "sentence": "A Critical business risk. Without MFA, a single stolen or phished password is enough to log in as an administrator. This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 MFA/2FA is not enabled for users connecting to the remote-access VPN. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-VPN-03",
      "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Separate VPN tunnels are not created by access need/user profile, with granular need-to-know access policies. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-VPN-04",
      "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Malware / Drive-by, Lateral Movement path \u2014 Endpoint posture checks performed (anti-malware, signatures, patches, device type) to allow only authorised, compliant devices \u2014 not in place. ATT&CK Initial Access (T1133 External Remote Services). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-40",
      "sentence": "A Critical risk. If admins sign in with only a password, one stolen or phished credential hands an attacker full control of the firewall and every rule on it.",
      "cisoVoice": "A gap here is a Phishing / Credential Theft exposure on the All surface. ATT&CK Credential Access (T1556.006 Modify Authentication Process: Multi-Factor Authentication).",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-41",
      "sentence": "A High risk. Without per-command control and logging, a rogue or compromised admin account can run any command with no approval and leave no trail to catch or investigate it.",
      "cisoVoice": "A gap here is a Lateral Movement, Phishing / Credential Theft exposure on the All surface. ATT&CK NA (\u2014).",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-42",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The minimum password length is not set to 12 or higher. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-43",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Password complexity is not set to require at least 3 character types. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-44",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 A new password differ from the previous one by 3 or more characters \u2014 not enforced. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-45",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The password change period is not set to 90 days or less. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-46",
      "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The maximum number of failed login attempts is not set to 5 or fewer. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-47",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The lockout timer is not set to 300 seconds or more. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-48",
      "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The lockout timer is not set to 300 seconds or more. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-42",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 CLI session timeout is not set to 10 minutes or less. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-43",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 CLI session timeout is not set to 10 minutes or less. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-44",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Web GUI timeout is not set to 10 minutes or less. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-45",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Web GUI timeout is not set to 10 minutes or less. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-46",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Idle session timeout is not set to 10 minutes or less. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-47",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Idle session timeout is not set to 10 minutes or less. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-48",
      "sentence": "A Low business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Does the management GUI use a secure TLS version (1.2 or higher) \u2014 not in place. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-49",
      "sentence": "A Low business risk. If the well-known default administrator username remains in place, attackers already know half the credential and can concentrate brute-force or credential-stuffing on the password alone. This raises the odds of an administrative account takeover. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 the default admin username is still present and guessable. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-50",
      "sentence": "A Low business risk. Without IPS/virtual patching on the management plane, exploits against the device's GUI/SSH admin services can compromise the firewall itself during the gap between vulnerability disclosure and patching. A compromised firewall undermines every control it enforces. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 admin GUI/SSH services have no virtual-patching layer between disclosure and patch. ATT&CK Defense Impairment (T1687 Exploitation for Defense Impairment). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-50",
      "sentence": "A Low business risk. Without a break-glass local admin account, an outage of centralised AAA (TACACS+/RADIUS/LDAP) can lock all administrators out, blocking incident response and recovery. Losing access during an incident magnifies its impact. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 no local fallback exists if centralised AAA fails. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-51",
      "sentence": "A Low business risk. If legacy SSHv1 remains enabled, administrators can negotiate a cryptographically weak session vulnerable to man-in-the-middle interception of management credentials. Captured admin credentials hand an attacker the keys to the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 legacy SSHv1 can still be negotiated on the management channel. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-52",
      "sentence": "A Low business risk. Short or weak host/RSA keys let an attacker feasibly decrypt or man-in-the-middle encrypted administrative sessions, exposing credentials and configuration. Compromised admin sessions expose the device's crown jewels. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 weak/short management keys undermine session confidentiality. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-51",
      "sentence": "A Low business risk. Without dedicated least-privilege API service accounts, shared or over-privileged automation credentials expand the blast radius of a leak and destroy per-actor accountability. A single leaked key then compromises far more than it should. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 automation runs on shared or over-privileged admin credentials. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-52",
      "sentence": "A Medium business risk. If the AD/LDAP channel is cleartext, an attacker on-path can capture directory bind credentials and user authentication traffic. Stolen directory credentials open the door to wider domain access. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 directory authentication traffic is sent in clear text. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-53",
      "sentence": "A Low business risk. Without restricting SSH to strong ciphers and MACs, weak/legacy algorithms allow downgrade or interception of the management session. A downgraded session can leak administrative credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 weak/legacy SSH ciphers or MACs are still permitted. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-54",
      "sentence": "A Low business risk. Allowing direct root/super-user SSH login removes individual accountability and gives attackers a single high-value target for brute force. A cracked root login yields unaccountable full control. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 direct root login over SSH is still permitted. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-56",
      "sentence": "A Low business risk. Leaving insecure daemons like FTP, finger and reverse-telnet running expands the device attack surface with cleartext and information-leaking services. Each extra service is another way onto the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft, Network Scanning path \u2014 insecure daemons such as FTP, finger or reverse-telnet remain enabled. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-54",
      "sentence": "A Low business risk. A weak, reused or default root/enable secret gives an attacker who obtains it full super-user control independent of named admin accounts. That single secret can bypass every named-account safeguard. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 the root/enable secret is weak, default or shared with admin accounts. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-57",
      "sentence": "A Low business risk. Without hardening the management/automation API, an exposed REST/NETCONF/XML endpoint becomes an unauthenticated or brute-forceable path to reconfigure the firewall. Direct API access can rewrite policy at will. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Phishing / Credential Theft path \u2014 the management API is exposed without TLS/PKI, source restriction or rate limits. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-55",
      "sentence": "A Low business risk. If directory and RADIUS authentication connections are unencrypted, admin and user credentials exchanged with LDAP/RADIUS servers can be intercepted on the network. This exposes AAA credentials to sniffing on the management network. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 directory and RADIUS authentication connections are unencrypted. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-56",
      "sentence": "A High business risk. If the firewall's LDAP/AD bind account holds domain-administrator rights, compromise of the firewall or its stored credentials hands an attacker privileged control of the directory. This turns a firewall compromise into a directory-wide one. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 the LDAP/AD bind account holds domain-admin rather than least-privilege rights. ATT&CK NA (\u2014). Kill-chain: Actions on Objectives.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-59",
      "sentence": "A Low business risk. If direct access to the underlying Linux/expert shell is unrestricted, an administrator or attacker can escalate to root and bypass CLI command authorisation and auditing. This undermines command accountability on the device. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 underlying-shell access is not restricted to the sanctioned CLI. ATT&CK Defense Impairment (T1686.002 Disable or Modify System Firewall: Network Device Firewall). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-60",
      "sentence": "A Low business risk. If the management REST API is left enabled when unused or open to any client, it presents an extra attack surface for configuration tampering by unauthorised clients. This widens the management attack surface unnecessarily. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 the management REST API is enabled and unrestricted. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-61",
      "sentence": "A Low business risk. If LLDP transmits freely on firewall interfaces, the device advertises its identity and details to peers, handing attackers useful network-reconnaissance data. This aids an attacker's mapping of the environment. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Network Scanning path \u2014 LLDP is transmitting device identity and details to peers. ATT&CK Reconnaissance (T1590.006 Gather Victim Network Information: Network Security Appliances). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-62",
      "sentence": "A Low business risk. Allowing SSHv1 or weak host keys and key-exchange groups lets attackers decrypt or man-in-the-middle administrative SSH sessions. This weakens protection of the admin channel. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 management SSH allows weak versions, host keys or key-exchange groups. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-IDN-57",
      "sentence": "A Low business risk. Without CAPTCHA on admin and user/VPN sign-in pages, automated brute-force and credential-stuffing tools can hammer the login endpoints unimpeded. This eases automated attacks on exposed portals. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 CAPTCHA is disabled on admin and portal sign-in pages. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-VPN-14",
      "sentence": "A Critical business risk. If the default fallback group is not excluded from remote-access VPN policies, newly created or directory-synced users can be silently granted broad VPN access they were never meant to have. At the internet edge this can silently over-provision remote access. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 the default fallback group is not excluded from remote-access VPN policies. ATT&CK Initial Access (T1133 External Remote Services). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-64",
      "sentence": "A Low business risk. If admin, SSL VPN, VPN portal and user-portal services share a port-protocol combination, enabling zone access for one inadvertently exposes the others, widening the attack surface. This risks unintentionally exposing management services. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 admin/access services share port-protocol combinations. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-65",
      "sentence": "A Low business risk. Permitting direct root login over SSH removes individual accountability and gives brute-force attackers a single high-value control-plane target. This weakens accountability and concentrates risk on one account. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 direct root SSH login is permitted. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-NGFW-ACC-66",
      "sentence": "Without SSH connection and rate limits, attackers can flood the management service to exhaust the control plane or drive high-volume password brute-force. This exposes the control plane to exhaustion and brute-force.",
      "cisoVoice": "Leaves a NA path \u2014 no SSH connection or rate limits throttle management connection attempts. ATT&CK Credential Access (T1110 Brute Force). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-04",
      "sentence": "A critical business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Default account disabled/renamed \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-05",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - VTY / management ACL \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-07",
      "sentence": "A low business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Named admin accounts \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-08",
      "sentence": "A high business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Role-based privilege levels \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-09",
      "sentence": "A high business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - TACACS+/RADIUS with local fallback \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-VPN-05",
      "sentence": "A critical business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path - MFA for remote-access VPN \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-NAC-01",
      "sentence": "A critical business risk. An unauthenticated access port lets any device onto the network with no identity check.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 an unauthenticated access port lets any device onto the network with no identity check.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-NAC-02",
      "sentence": "A high business risk. Without dynamic VLAN/dACL assignment, authenticated users all land in the same broad segment.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 without dynamic VLAN/dACL assignment, authenticated users all land in the same broad segment.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-SDN-01",
      "sentence": "A high business risk. A compromised SDN/fabric controller reconfigures the entire network at once.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a compromised SDN/fabric controller reconfigures the entire network at once.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-SDN-02",
      "sentence": "A high business risk. Unauthenticated or cleartext controller APIs let an attacker push malicious network config.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 unauthenticated or cleartext controller APIs let an attacker push malicious network config.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-AUTO-01",
      "sentence": "A high business risk. Cleartext or unauthenticated NETCONF/RESTCONF/gNMI access hands an attacker programmatic control of the device.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 cleartext or unauthenticated NETCONF/RESTCONF/gNMI access hands an attacker programmatic control of the device.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-AUTO-02",
      "sentence": "A high business risk. Plaintext automation credentials in scripts or repos are a direct path to mass device compromise.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 plaintext automation credentials in scripts or repos are a direct path to mass device compromise.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-16",
      "sentence": "A high business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - MFA for administrative access \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-RTSW-MGMT-17",
      "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Encrypted AAA transport (RadSec / TACACS+ TLS) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-TRUST-01",
      "sentence": "A high business risk. Without certificate-based mutual auth, a rogue device can join the fabric and receive policy/routes.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 without certificate-based mutual auth, a rogue device can join the fabric and receive policy/routes.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-TRUST-02",
      "sentence": "A high business risk. Unsecured ZTP lets an attacker onboard a rogue or tampered edge and inject it into the fabric.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 unsecured ZTP lets an attacker onboard a rogue or tampered edge and inject it into the fabric.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-TRUST-03",
      "sentence": "A medium business risk. Expired or un-revocable certificates break the fabric or leave compromised devices trusted.",
      "cisoVoice": "Leaves a Availability path \u2014 expired or un-revocable certificates break the fabric or leave compromised devices trusted.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-TRUST-04",
      "sentence": "A medium business risk. A compromised root CA lets an attacker mint trusted identities for the entire fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a compromised root CA lets an attacker mint trusted identities for the entire fabric.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-ADMIN-01",
      "sentence": "A high business risk. A stolen controller admin credential without MFA reconfigures the entire fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a stolen controller admin credential without MFA reconfigures the entire fabric.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-ADMIN-02",
      "sentence": "A high business risk. Over-broad admin roles let any operator (or breached tenant) alter the whole fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 over-broad admin roles let any operator (or breached tenant) alter the whole fabric.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-ADMIN-03",
      "sentence": "A high business risk. Cleartext or open management exposes controller credentials and widens the attack surface.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 cleartext or open management exposes controller credentials and widens the attack surface.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-ADMIN-04",
      "sentence": "A high business risk. Default SD-WAN accounts (e.g. elem-admin) are the first thing attackers try.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 default SD-WAN accounts (e.g. elem-admin) are the first thing attackers try.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-ADMIN-05",
      "sentence": "A high business risk. An unsecured controller API hands an attacker programmatic control of the fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 an unsecured controller API hands an attacker programmatic control of the fabric.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SDWAN-ADMIN-06",
      "sentence": "A high business risk. A weakly-secured cloud SD-WAN tenant is an internet-reachable path to the whole fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a weakly-secured cloud SD-WAN tenant is an internet-reachable path to the whole fabric.",
      "tech": "SDWAN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-IDN-01",
      "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Directory integration \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-IDN-02",
      "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Identity-based rules \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-IDN-03",
      "sentence": "A medium business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 IP-to-user mapping \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-IDN-04",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Least-priv identity account \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-IDN-05",
      "sentence": "A medium business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Identity on trusted interfaces \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-01",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Secure mgmt protocols \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-02",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin IP restriction \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-03",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Default account disabled \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-04",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Named admin accounts \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-05",
      "sentence": "A medium business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 TACACS+/LDAP admin lifecycle \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-06",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Role-based profiles / SoD \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-07",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin MFA \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-08",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin session timeout \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-09",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Account lockout \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-10",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Strong password policy \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-13",
      "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin jump host / PAW \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-ACC-14",
      "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Dedicated admin account \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-SWG-IDN-06",
      "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Enforce policy on unauthenticated traffic \u2014 not in place.",
      "tech": "SWG",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-01",
      "sentence": "A critical business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 User MFA / 2FA \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-02",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Endpoint posture checks \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-03",
      "sentence": "A low business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Idle / session timeout \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-04",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Deny non-compliant by default \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACCESS-01",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Need-to-know tunnels / policy \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACCESS-02",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Least-privilege authorization \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-01",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Dedicated management interface \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-02",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Secure mgmt protocols \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-03",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin IP restriction \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-04",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Default account disabled \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-05",
      "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Named admin accounts \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-06",
      "sentence": "A medium business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 TACACS+/LDAP admin lifecycle \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-07",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Role-based admin profiles \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-08",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin MFA \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-09",
      "sentence": "A low business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Lockout + session timeout \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-10",
      "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Strong password policy \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-11",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Password-recovery disabled \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-12",
      "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Legal login banner \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACCESS-03",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Default-deny rule-base \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-13",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin via jump host / bastion \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-06",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 User portal brute-force protection \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-07",
      "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Device/machine certificate auth \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-14",
      "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Disable OS shell (lockdown mode) \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-15",
      "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Local account password rotation \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-AUTH-08",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Encrypted directory channel (LDAPS) \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-VPN-ACC-16",
      "sentence": "A medium business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Console access protection \u2014 not in place.",
      "tech": "VPN",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ENC-04",
      "sentence": "A critical business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 802.1X / EAP enterprise auth \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ENC-05",
      "sentence": "A low business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 MAC-address filtering \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-01",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Dedicated management interface \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-02",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Secure mgmt protocols \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-03",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin IP restriction \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-04",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Default account disabled \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-05",
      "sentence": "A low business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Named admin accounts \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-06",
      "sentence": "A medium business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 TACACS+/LDAP admin lifecycle \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-07",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Role-based admin profiles \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-08",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin MFA \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ENC-10",
      "sentence": "A high business risk. Password-based EAP exposes credentials to cracking and relay; certificate-based EAP-TLS removes the shared-secret weakness.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 password-based EAP exposes credentials to cracking and relay; certificate-based EAP-TLS removes the shared-secret weakness.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ENC-11",
      "sentence": "A high business risk. Without client server-certificate validation, an evil-twin AP harvests user credentials by impersonating the corporate SSID.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 without client server-certificate validation, an evil-twin AP harvests user credentials by impersonating the corporate SSID.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-GUEST-01",
      "sentence": "A medium business risk. A captive portal without valid HTTPS lets attackers spoof the login page or intercept guest submissions.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 a captive portal without valid HTTPS lets attackers spoof the login page or intercept guest submissions.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-GUEST-02",
      "sentence": "A medium business risk. A shared, never-expiring guest password spreads freely and gives long-lived unmanaged access.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 a shared, never-expiring guest password spreads freely and gives long-lived unmanaged access.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-BYOD-01",
      "sentence": "A high business risk. A single shared PSK for all BYOD/IoT devices cannot be revoked per device and lets one leaked key expose the SSID.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 a single shared PSK for all BYOD/IoT devices cannot be revoked per device and lets one leaked key expose the SSID.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-CLOUD-01",
      "sentence": "A high business risk. A compromised cloud WLAN dashboard reconfigures every AP and SSID in the estate at once.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 a compromised cloud WLAN dashboard reconfigures every AP and SSID in the estate at once.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-10",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Strong TLS management \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-11",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin password policy \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-12",
      "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin account lockout \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-13",
      "sentence": "A medium business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin idle timeout \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-14",
      "sentence": "A low business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Non-standard management ports \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-15",
      "sentence": "A medium business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Trusted management certificate \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    },
    {
      "controlId": "CyQ-WL-ACC-16",
      "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Console port protection \u2014 not in place.",
      "tech": "Wireless",
      "category": "Access & Identity"
    }
  ],
  "Logging & SOC": [
    {
      "controlId": "CyQ-AM-LOG-01",
      "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Malware-event logging \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-AM-LOG-02",
      "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 SIEM forwarding \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-AM-LOG-03",
      "sentence": "A low business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Appliance health monitoring \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-AM-LOG-04",
      "sentence": "A low business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a malware path \u2014 Log retention \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-AM-LOG-05",
      "sentence": "A medium business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Admin audit trail \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-AM-LOG-06",
      "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 SIEM correlation use-cases for AM logs \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-AM-LOG-07",
      "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 SOAR / automation response integration \u2014 not in place.",
      "tech": "AntiMalware",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-01",
      "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 Logging of intrusion/exploit attempts is not enabled.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-02",
      "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 IPS threat logs are not forwarded to a central SIEM.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-03",
      "sentence": "A low business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 Admin configuration changes are not captured in an audit trail.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-04",
      "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a service-disruption path \u2014 IPS appliance health is not monitored with alerting.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-05",
      "sentence": "A low business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 Log retention is not configured to a defined period.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-06",
      "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 No SIEM correlation use-cases are written for IPS logs.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-07",
      "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 The IPS is not integrated with SOAR / automation.",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-SOC-01",
      "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 User-to-IP identity mapping is not enabled, so events can't be tied to users",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-IPS-LOG-08",
      "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Weakens detection & response \u2014 Log/event forwarding to syslog/SIEM is not encrypted (cleartext)",
      "tech": "IPS",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-VIS-01",
      "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Flow / dependency mapping \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-VIS-02",
      "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Continuous east-west visibility \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-01",
      "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Flow logging (allow + deny) \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-02",
      "sentence": "A medium business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Admin audit trail \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-03",
      "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - SIEM forwarding \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-04",
      "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Lateral-movement use-cases \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-05",
      "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - SOAR workload quarantine \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-06",
      "sentence": "A low business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path - Platform health monitoring \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-07",
      "sentence": "A low business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a lateral-movement path - Log retention \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-VIS-04",
      "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Automated policy discovery \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-POL-07",
      "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Monitor-mode policy validation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-08",
      "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Threat-intel / IOC enrichment \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-MSEG-SOC-09",
      "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Deception / honeypot integration \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NAC-INTEG-03",
      "sentence": "A high business risk. Raw NAC logs are never turned into detections for credential attacks or rogue onboarding.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 raw NAC logs are never turned into detections for credential attacks or rogue onboarding.",
      "tech": "NAC",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NAC-SOC-01",
      "sentence": "A high business risk. Without NAC logs, credential attacks, MAB abuse and rogue onboarding run undetected.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 without NAC logs, credential attacks, MAB abuse and rogue onboarding run undetected.",
      "tech": "NAC",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NAC-SOC-02",
      "sentence": "A medium business risk. Unrecorded policy changes hide tampering with who can access the network.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 unrecorded policy changes hide tampering with who can access the network.",
      "tech": "NAC",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NAC-SOC-03",
      "sentence": "A high business risk. NAC alerts that stay on the appliance are invisible to the SOC.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 NAC alerts that stay on the appliance are invisible to the SOC.",
      "tech": "NAC",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NAC-SOC-04",
      "sentence": "A low business risk. A failed policy node goes unnoticed, silently dropping enforcement or connectivity.",
      "cisoVoice": "Leaves a Availability path \u2014 a failed policy node goes unnoticed, silently dropping enforcement or connectivity.",
      "tech": "NAC",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NAC-SOC-05",
      "sentence": "A low business risk. Short retention erases the auth evidence needed to investigate account or device compromise.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 short retention erases the auth evidence needed to investigate account or device compromise.",
      "tech": "NAC",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-01",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A disk space alert threshold is not set to notify before storage fills up. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-01",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Audit logs are not configured to track configuration changes made by admins. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-02",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The NGFWs integrated with a centralised NMS to monitor health parameters \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-03",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 The SNMP agent is not disabled. ATT&CK Discovery (T1082 System Information Discovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-04",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SNMPv3 is not used (rather than SNMP v1/v2c). ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-05",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 Only trusted hosts are not allowed to access SNMPv3. ATT&CK Discovery (T1082 System Information Discovery). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-06",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SNMPv3 is not configured for event polling by the centralised NMS. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-07",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SNMPv3 traps are not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-08",
      "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SNMPv3 trap receivers properly are not configured. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-02",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Event logging is not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-03",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Logging is not enabled on all access policies to capture traffic flows. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-04",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 The audit log retained permanently (non-overwriting / immutable) \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-05",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Cplogs are not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-06",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Implied rules and default policies are not logged. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-07",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Logging is not enabled for global properties tracking. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-08",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Syslog logging is not configured. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-09",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Logging is not enabled under high data-plane (DP) load. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-10",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Centralized logging and reporting is not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-11",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Firewall logs are not forwarded to a centralised SIEM for anomaly/threat detection. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-12",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Log transmission to the centralized management/analysis server is not encrypted. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-13",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 SIEM correlation use-cases for firewall logs \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-14",
      "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 SOAR / automation response integration \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-09",
      "sentence": "A High business risk. Without alerts on CPU, memory and session-table exhaustion, a resource-based DoS or capacity failure can silently degrade or take the firewall offline before anyone notices. An unnoticed outage can sever connectivity for the whole estate. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 resource-exhaustion conditions are not alerted on. ATT&CK Impact (T1499 Endpoint Denial of Service). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-LOG-15",
      "sentence": "A Low business risk. If critical system and security events are only written to logs and not pushed to administrators, serious incidents may go unseen until damage is done. Delayed awareness lengthens attacker dwell time. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 critical events are only logged, with no push notification. ATT&CK NA (\u2014). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-10",
      "sentence": "A Low business risk. If SNMP write/set access is enabled, an attacker who learns the community or credentials could reconfigure the firewall over SNMP. Remote reconfiguration can silently weaken every defence. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SNMP write/set access remains enabled. ATT&CK Defense Impairment (T1686.002 Disable or Modify System Firewall: Network Device Firewall). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-NGFW-MON-11",
      "sentence": "A Low business risk. Without strong SNMPv3 authentication and privacy, monitoring traffic can be intercepted or spoofed, exposing device configuration and enabling reconnaissance. Leaked MIB data hands attackers a map of the device. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 SNMPv3 relies on weak or absent crypto. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-01",
      "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Logging + accurate timestamps \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-02",
      "sentence": "A medium business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Admin config-change audit trail \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-03",
      "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - SIEM forwarding \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-04",
      "sentence": "A medium business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a C2 / Botnet path - NetFlow / sFlow / IPFIX export \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-05",
      "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Device SIEM use-cases \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-06",
      "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path - SOAR isolate device / port \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-07",
      "sentence": "A low business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path - NMS / SNMPv3 health monitoring \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-08",
      "sentence": "A low business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path - Log retention to policy \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-RTSW-SOC-09",
      "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path - Encrypted log transport (TLS syslog) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-01",
      "sentence": "A high business risk. Without fabric logs, rogue onboarding, tunnel abuse and policy tampering run undetected.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 without fabric logs, rogue onboarding, tunnel abuse and policy tampering run undetected.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-02",
      "sentence": "A medium business risk. Unrecorded config changes hide tampering with the fabric.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 unrecorded config changes hide tampering with the fabric.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-03",
      "sentence": "A high business risk. Fabric alerts that stay on the controller are invisible to the SOC.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 fabric alerts that stay on the controller are invisible to the SOC.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-04",
      "sentence": "A high business risk. Raw fabric logs are never turned into detections for rogue onboarding or tampering.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 raw fabric logs are never turned into detections for rogue onboarding or tampering.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-05",
      "sentence": "A high business risk. Response stays manual while an attacker uses a compromised edge.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 response stays manual while an attacker uses a compromised edge.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-06",
      "sentence": "A low business risk. A failed controller or edge goes unnoticed, dropping connectivity.",
      "cisoVoice": "Leaves a Availability path \u2014 a failed controller or edge goes unnoticed, dropping connectivity.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SDWAN-SOC-07",
      "sentence": "A low business risk. Short retention erases the evidence needed to investigate a fabric breach.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 short retention erases the evidence needed to investigate a fabric breach.",
      "tech": "SDWAN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-01",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Access-request logging \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-02",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Category / app logging \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-03",
      "sentence": "A medium business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Username logging \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-04",
      "sentence": "A medium business risk. Sensitive data walks out over the web with nothing inspecting the upload. This has been exploited in the real world \u2014 the MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Download / data-volume logging \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-05",
      "sentence": "A medium business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin audit trail \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-06",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 SIEM forwarding \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-07",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 SIEM correlation use-cases \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-08",
      "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 SOAR / automation response \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-09",
      "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Web-activity monitoring practice \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-10",
      "sentence": "A low business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Health monitoring (NMS/SNMP) \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-SWG-SOC-11",
      "sentence": "A low business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Log retention \u2014 not in place.",
      "tech": "SWG",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-01",
      "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Access / auth / connect logging \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-02",
      "sentence": "A medium business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin audit trail \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-03",
      "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 SIEM forwarding \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-04",
      "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 SIEM use-cases (impossible-travel) \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-05",
      "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 SOAR response \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-06",
      "sentence": "A low business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Health monitoring (NMS/SNMP) \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-07",
      "sentence": "A low business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a attack path \u2014 Log retention \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-VPN-SOC-08",
      "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Encrypted syslog transport \u2014 not in place.",
      "tech": "VPN",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-01",
      "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 Attack / event logging \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-02",
      "sentence": "A medium business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 Admin audit trail \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-03",
      "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 SIEM forwarding \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-04",
      "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 WLAN SIEM use-cases \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-05",
      "sentence": "A high business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 SOAR de-auth / quarantine \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-06",
      "sentence": "A low business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 NMS / SNMPv3 health monitoring \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-07",
      "sentence": "A low business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a wireless attack path \u2014 Log retention \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    },
    {
      "controlId": "CyQ-WL-SOC-08",
      "sentence": "A medium business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Rogue AP path \u2014 Encrypted log transport \u2014 not in place.",
      "tech": "Wireless",
      "category": "Logging & SOC"
    }
  ],
  "Policy & Rulebase": [
    {
      "controlId": "CyQ-MSEG-POL-01",
      "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Business-function compartmentalisation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-POL-02",
      "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path - Sensitive-data isolation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-POL-03",
      "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Prod / non-prod segregation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-POL-04",
      "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Default-deny app-tier flows \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-POL-05",
      "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - End-user compute segmentation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-POL-06",
      "sentence": "A medium business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Per-segment VLAN / L2 isolation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-01",
      "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Block legacy clear-text protocols \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-02",
      "sentence": "A critical business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Restrict SMB \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-03",
      "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Restrict NetBIOS \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-04",
      "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Restrict MSRPC / WMI \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-05",
      "sentence": "A critical business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Restrict RDP \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-06",
      "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Restrict SSH \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-SYS-05",
      "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Vulnerability-aware segmentation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-PROTO-07",
      "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path - Restrict DNS \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-MSEG-POL-08",
      "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path - Compliance-scope isolation \u2014 not in place.",
      "tech": "Microsegmentation",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NAC-POSTURE-03",
      "sentence": "A high business risk. Posture assessment without enforcement is theatre \u2014 non-compliant devices still get in.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 posture assessment without enforcement is theatre \u2014 non-compliant devices still get in.",
      "tech": "NAC",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NAC-POLICY-01",
      "sentence": "A high business risk. A flat permit policy lets any authenticated device reach the whole network.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 a flat permit policy lets any authenticated device reach the whole network.",
      "tech": "NAC",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NAC-POLICY-02",
      "sentence": "A high business risk. Without dynamic authorization, every endpoint lands in the same broad segment regardless of trust.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 without dynamic authorization, every endpoint lands in the same broad segment regardless of trust.",
      "tech": "NAC",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NAC-POLICY-04",
      "sentence": "A high business risk. Without default-deny, an unknown or rogue device gets access before it is ever evaluated.",
      "cisoVoice": "Leaves a Rogue Device path \u2014 without default-deny, an unknown or rogue device gets access before it is ever evaluated.",
      "tech": "NAC",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NAC-SEG-01",
      "sentence": "A high business risk. Without group-based segmentation, a compromised IoT/guest device can move laterally to corporate.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 without group-based segmentation, a compromised IoT/guest device can move laterally to corporate.",
      "tech": "NAC",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NAC-SEG-02",
      "sentence": "A high business risk. Without CoA, a quarantine or policy change never reaches an already-connected attacker.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 without CoA, a quarantine or policy change never reaches an already-connected attacker.",
      "tech": "NAC",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-01",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Stateful inspection is not enabled on the NGFWs. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-05",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Out-of-state TCP packets are not dropped. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-06",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation path \u2014 Out-of-state ICMP packets are not dropped. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-07",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 'Accept RIP' is not disabled. ATT&CK Credential Access (T1557 Adversary-in-the-Middle). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-08",
      "sentence": "A Medium business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 DNS zone transfer over TCP is not disabled. ATT&CK Reconnaissance (T1590.004 Network Topology). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-09",
      "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 DNS queries over UDP are not disabled (where applicable). ATT&CK Command and Control (T1071.004 DNS). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-10",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 ICMP requests disabled/limited \u2014 not in place. ATT&CK Reconnaissance (T1595.001 Scanning IP Blocks). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-DEV-01",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Bi-directional NAT is not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-DEV-02",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Automatic ARP configuration for NAT is not enabled. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-13",
      "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Reconnaissance path \u2014 A stealth rule is not configured to allow firewall access only from selected hosts and deny others. ATT&CK Reconnaissance (T1590.006 Network Security Appliances). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-16",
      "sentence": "A Critical business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 A default drop/cleanup rule is not configured. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-17",
      "sentence": "A High business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow rules with 'ANY' in source, destination, service/protocol, application or user fields with a permissive action. ATT&CK NA (\u2014). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-18",
      "sentence": "A Critical business risk. Managing the device over unencrypted protocols exposes credentials and sessions to sniffing and hijack on the network path (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Firewall policies are not enforced to disallow remote administration access (RDP, SSH) directly from the internet. ATT&CK Initial Access (T1133 External Remote Services). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-19",
      "sentence": "A Medium business risk. If Telnet (or HTTP) is left open for management, admin passwords travel in clear text and anyone on the path can capture them and take over the device \u2014 these legacy protocols have no encryption or integrity protection (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Firewall policies are not enforced to disallow Telnet across the enterprise. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-20",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow FTP across the enterprise. ATT&CK Exfiltration (T1048.003 Unencrypted Non-C2). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-21",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow Rlogin across the enterprise. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-22",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow FTP across the enterprise. ATT&CK Exfiltration (T1048.003 Unencrypted Non-C2). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-23",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow or restrict SMB between selected sources and destinations. ATT&CK Lateral Movement (T1021 Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-24",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow or restrict NetBIOS between selected sources and destinations. ATT&CK Lateral Movement (T1021 Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-25",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to disallow or restrict MSRPC/WMI between selected sources and destinations. ATT&CK Lateral Movement (T1021 Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-26",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Firewall policies are not enforced to restrict RDP between selected sources and destinations. ATT&CK Lateral Movement (T1021 Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-27",
      "sentence": "A Medium business risk. Managing the device over unencrypted protocols exposes credentials and sessions to sniffing and hijack on the network path (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Firewall policies are not enforced to restrict SSH between selected sources and destinations. ATT&CK Lateral Movement (T1021 Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-28",
      "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Firewall policies are not enforced to restrict access to virtual infrastructure management consoles (VMware vCenter, Hyper-V, etc.) from selected sources. ATT&CK Lateral Movement (T1210 Exploitation of Remote Services). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-30",
      "sentence": "A Medium business risk. Managing the device over unencrypted protocols exposes credentials and sessions to sniffing and hijack on the network path (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Identity (user-ID) based access policies are not enforced for administrative access (RDP, SSH, DB) through the firewalls. ATT&CK Initial Access (T1078 Valid Accounts). Kill-chain: Actions-on-Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-31",
      "sentence": "A Low business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 The firewalls integrated with Active Directory to map internal IPs to user names \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-32",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Firewall policies uniquely named to avoid confusion and misconfiguration \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-33",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Hit count is not enabled for firewall policies. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-34",
      "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Have Local-in policies been applied \u2014 not in place. ATT&CK Initial Access (T1190 Exploit Public-Facing Application). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-35",
      "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Vulnerability Exploitation, Lateral Movement path \u2014 Have Check Point Sections and Titles been used to organise the rulebase \u2014 not in place. ATT&CK NA (\u2014). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-VPN-10",
      "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Split tunneling is not disabled or controlled so remote-access traffic is routed through the NGFW for inspection. ATT&CK Exfiltration (T1048 Exfiltration Over Alternative Protocol). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-58",
      "sentence": "A Medium risk. Without geo-blocking, your firewall accepts connections from every country on earth \u2014 including regions you never do business with, where much attack and botnet traffic originates.",
      "cisoVoice": "A gap here is a C2 / Botnet, Vulnerability Exploitation exposure on the Perimeter surface. ATT&CK Command and Control (T1071 Application Layer Protocol).",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-64",
      "sentence": "A Low business risk. If application allow rules are not set to 'application-default', permitted apps can run on any port, letting attackers tunnel prohibited traffic through legitimate application rules. On its own it is a rulebase-hygiene gap rather than a direct breach. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Phishing / Credential Theft path \u2014 application allow rules are not confined to 'application-default' ports. ATT&CK Command and Control (T1571 Non-Standard Port). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-65",
      "sentence": "A High business risk. Without rate-limiting rules, a flood of connections or bandwidth from abusive sources can exhaust firewall and downstream capacity, causing denial of service. This threatens availability of the protected services. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a DDoS / Availability path \u2014 no rate-limiting rules bound connections or bandwidth from abusive sources. ATT&CK Impact (T1498 Network Denial of Service). Kill-chain: Actions on Objectives.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-ACC-58",
      "sentence": "A Medium business risk. Without 802.1X on access interfaces, an attacker who plugs into or spoofs a port can forward traffic through the firewall and bypass link-layer access controls. This is a physical/link-layer access gap on internal interfaces. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 access interfaces do not enforce 802.1X port security. ATT&CK NA (\u2014). Kill-chain: Delivery.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-NGFW-POL-72",
      "sentence": "A Low business risk. Without Stealth Mode, the firewall replies to blocked probes with RST/ICMP, giving port scanners the open/closed feedback they need to map and target it. This makes the appliance visible to scanners. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Network Scanning path \u2014 Stealth Mode is disabled, so blocked probes get RST/ICMP responses. ATT&CK Reconnaissance (T1595 Active Scanning). Kill-chain: Reconnaissance.",
      "tech": "NGFW",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-SEG-01",
      "sentence": "A high business risk. A flat overlay lets a compromise in one site or segment reach the whole WAN.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 a flat overlay lets a compromise in one site or segment reach the whole WAN.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-SEG-02",
      "sentence": "A high business risk. Untrusted segments sharing the fabric with corporate give attackers a lateral path.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 untrusted segments sharing the fabric with corporate give attackers a lateral path.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-SEG-03",
      "sentence": "A high business risk. Without default-deny, unlisted inter-segment flows are allowed, defeating segmentation.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 without default-deny, unlisted inter-segment flows are allowed, defeating segmentation.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-04",
      "sentence": "A medium business risk. Permissive egress lets malware and exfiltration leave the branch unchecked.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 permissive egress lets malware and exfiltration leave the branch unchecked.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-POLICY-01",
      "sentence": "A low business risk. Locally-editable or unmanaged routing policy can be tampered to reroute or expose traffic.",
      "cisoVoice": "Leaves a Management-Plane path \u2014 locally-editable or unmanaged routing policy can be tampered to reroute or expose traffic.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-POLICY-02",
      "sentence": "A low business risk. Steering rules that skip inspection create an unmonitored path around security controls.",
      "cisoVoice": "Leaves a Defense Evasion path \u2014 steering rules that skip inspection create an unmonitored path around security controls.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-POLICY-03",
      "sentence": "A medium business risk. IP-based policy follows network position, not the user, so it fails open for roaming users and reassigned addresses.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 IP-based policy follows network position, not the user, so it fails open for roaming users and reassigned addresses.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-BREAK-08",
      "sentence": "A medium business risk. Without geo-based rules, the edge accepts and initiates traffic to high-risk countries with no business need.",
      "cisoVoice": "Leaves a Exploitation path \u2014 Without geo-based rules, the edge accepts and initiates traffic to high-risk countries with no business need.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-SDWAN-SEG-04",
      "sentence": "A high business risk. Flat overlay reachability lets any on-net host reach private applications directly, without per-app authorization.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Flat overlay reachability lets any on-net host reach private applications directly, without per-app authorization.",
      "tech": "SDWAN",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-01",
      "sentence": "A high business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Wireless / wired segregation \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-02",
      "sentence": "A high business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Guest / personal isolation \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-03",
      "sentence": "A high business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 SSID-to-VLAN mapping \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-04",
      "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Client isolation on guest \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-05",
      "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Per-user role-based access \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-06",
      "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 IP/ARP anti-spoofing \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    },
    {
      "controlId": "CyQ-WL-SEG-07",
      "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 DHCP enforcement \u2014 not in place.",
      "tech": "Wireless",
      "category": "Policy & Rulebase"
    }
  ],
  "Cryptography": [
    {
      "controlId": "CyQ-NAC-AUTH-04",
      "sentence": "A medium business risk. Weak or cleartext RADIUS exposes shared secrets and auth attributes to interception.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 weak or cleartext RADIUS exposes shared secrets and auth attributes to interception.",
      "tech": "NAC",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NAC-SYS-07",
      "sentence": "A medium business risk. Without FIPS mode the platform may negotiate weak, non-approved algorithms that fail to protect authentication traffic.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 without FIPS mode the platform may negotiate weak, non-approved algorithms that fail to protect authentication traffic.",
      "tech": "NAC",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NAC-SYS-08",
      "sentence": "A medium business risk. Legacy TLS and weak ciphers let an interceptor downgrade and read portal, admin and API traffic.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 legacy TLS and weak ciphers let an interceptor downgrade and read portal, admin and API traffic.",
      "tech": "NAC",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-ACC-01",
      "sentence": "A Low business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 No disabled static keys for TLS and switched to dynamic certificates in place. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-ACC-02",
      "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 'Global Strong Encryption' is not enabled on the NGFW to enforce stronger cipher suites across all services. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-05",
      "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Strong encryption algorithms (e.g. AES, SHA-256) are not used as the standard for remote-access security. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-06",
      "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 A trusted, signed certificate is not applied to the VPN portal. ATT&CK Credential Access (T1557 Adversary-in-the-Middle). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-07",
      "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 TLS versions are not limited to strong/current versions for the SSL VPN. ATT&CK Defense Impairment (T1689 Downgrade Attack). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-08",
      "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 The remote-access VPN certificate valid \u2014 not in place. ATT&CK Credential Access (T1557 Adversary-in-the-Middle). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-09",
      "sentence": "A Medium business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 Post-Quantum key exchange is not enabled on IKEv2 VPNs. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-11",
      "sentence": "A Medium business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a Lateral Movement path \u2014 Perfect Forward Secrecy (PFS) with a strong DH group is not enabled for VPN tunnels. ATT&CK Credential Access (T1040 Network Sniffing). Kill-chain: NA.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-VPN-12",
      "sentence": "A High risk. Aggressive Mode exposes the pre-shared-key hash on the wire, letting an attacker capture it and crack the VPN password offline.",
      "cisoVoice": "A gap here is a Phishing / Credential Theft exposure on the Perimeter surface. ATT&CK Credential Access (T1040 Network Sniffing).",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-NGFW-SSL-06",
      "sentence": "A Low business risk. If decryption profiles do not block expired certificates, untrusted issuers and weak TLS, malware and C2 can hide inside sessions that quietly fail validation. An encrypted evasion channel defeats inspection. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
      "cisoVoice": "Leaves a NA path \u2014 sessions with failed certificate validation or weak TLS are still allowed. ATT&CK Command and Control (T1573 Encrypted Channel). Kill-chain: Exploitation.",
      "tech": "NGFW",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-RTSW-VPN-01",
      "sentence": "A high business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path - Strong VPN crypto (AES/SHA-256) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-RTSW-VPN-02",
      "sentence": "A high business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path - IKEv2 (not IKEv1 / legacy) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-RTSW-VPN-03",
      "sentence": "A medium business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Eavesdropping path - Perfect Forward Secrecy (PFS) \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-RTSW-VPN-04",
      "sentence": "A high business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path - Trusted / valid certificate \u2014 not in place.",
      "tech": "RoutersSwitches",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-RTSW-NAC-03",
      "sentence": "A high business risk. Unencrypted switch links let an attacker with tap or physical access read or alter traffic in transit.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 unencrypted switch links let an attacker with tap or physical access read or alter traffic in transit.",
      "tech": "RoutersSwitches",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-RTSW-SDN-04",
      "sentence": "A high business risk. Weak SD-WAN control-plane trust or tunnel crypto lets an attacker join the fabric or intercept WAN traffic.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 weak SD-WAN control-plane trust or tunnel crypto lets an attacker join the fabric or intercept WAN traffic.",
      "tech": "RoutersSwitches",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-SDWAN-CRYPTO-01",
      "sentence": "A high business risk. Weak or absent tunnel encryption lets an attacker intercept or alter WAN traffic in transit.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 weak or absent tunnel encryption lets an attacker intercept or alter WAN traffic in transit.",
      "tech": "SDWAN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-SDWAN-CRYPTO-02",
      "sentence": "A high business risk. Legacy IKEv1 or weak DH groups let an attacker downgrade or crack tunnel keys.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 legacy IKEv1 or weak DH groups let an attacker downgrade or crack tunnel keys.",
      "tech": "SDWAN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-SDWAN-CRYPTO-03",
      "sentence": "A low business risk. Keys that never rotate widen the window for a captured key to decrypt traffic.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 keys that never rotate widen the window for a captured key to decrypt traffic.",
      "tech": "SDWAN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-SDWAN-CRYPTO-04",
      "sentence": "A high business risk. Unprotected control-plane traffic exposes routes, keys and policy to interception or tampering.",
      "cisoVoice": "Leaves a Adversary-in-the-Middle path \u2014 unprotected control-plane traffic exposes routes, keys and policy to interception or tampering.",
      "tech": "SDWAN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-SDWAN-CRYPTO-05",
      "sentence": "A medium business risk. A single shared group key means one captured key exposes every overlay tunnel at once.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 A single shared group key means one captured key exposes every overlay tunnel at once.",
      "tech": "SDWAN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-SDWAN-CRYPTO-06",
      "sentence": "A medium business risk. Traffic on an untrusted third-party L2 segment is exposed until it is encapsulated into the overlay.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 Traffic on an untrusted third-party L2 segment is exposed until it is encapsulated into the overlay.",
      "tech": "SDWAN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-01",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Strong algorithms (AES/SHA-256) \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-02",
      "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Signed portal certificate \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-03",
      "sentence": "A medium business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Certificate validity \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-04",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 TLS version limiting \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-05",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 PFS + strong DH \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-06",
      "sentence": "A low business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Post-quantum IKEv2 \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-07",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Minimum 2048-bit key strength \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-08",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Private keys in HSM / key vault \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-09",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 IKEv2 enforced, IKEv1 disabled \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-10",
      "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Certificate revocation checking (OCSP/CRL) \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-VPN-CRYPTO-11",
      "sentence": "A medium business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 Certificate expiry monitoring \u2014 not in place.",
      "tech": "VPN",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-01",
      "sentence": "A critical business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 WPA2-AES standard \u2014 not in place.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-02",
      "sentence": "A high business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 WPA3 enablement \u2014 not in place.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-03",
      "sentence": "A high business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 Disable WEP / WPA / TKIP \u2014 not in place.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-07",
      "sentence": "A high business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 802.11w PMF \u2014 not in place.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-08",
      "sentence": "A medium business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Unauthorized Access path \u2014 Strong / rotated PSK \u2014 not in place.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-09",
      "sentence": "A high business risk. Without WPA3-Enterprise's stronger suite, sensitive wireless traffic uses weaker crypto more exposed to capture.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 without WPA3-Enterprise's stronger suite, sensitive wireless traffic uses weaker crypto more exposed to capture.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-ENC-12",
      "sentence": "A low business risk. Unprotected RADIUS traffic can expose authentication attributes and shared secrets to interception.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 unprotected RADIUS traffic can expose authentication attributes and shared secrets to interception.",
      "tech": "Wireless",
      "category": "Cryptography"
    },
    {
      "controlId": "CyQ-WL-GUEST-03",
      "sentence": "A medium business risk. A fully open guest SSID lets anyone nearby passively snoop guest traffic; OWE encrypts it without a password.",
      "cisoVoice": "Leaves a Eavesdropping path \u2014 a fully open guest SSID lets anyone nearby passively snoop guest traffic; OWE encrypts it without a password.",
      "tech": "Wireless",
      "category": "Cryptography"
    }
  ],
  "SASE / Cloud Delivery": [
    {
      "controlId": "CyQ-SWG-SASE-01",
      "sentence": "A critical business risk. Endpoints that bypass the SASE cloud send traffic to the internet with no inspection. This has been exploited in the real world \u2014 attackers exploit any path that escapes web inspection. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Endpoints without a healthy forwarding client send traffic straight to the internet, uninspected.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-02",
      "sentence": "A high business risk. A single tunnel or PoP failure leaves a whole site unprotected or offline. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 A single tunnel failure drops branch protection or connectivity.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-03",
      "sentence": "A critical business risk. Split-tunnel bypass means a large share of user traffic is never inspected. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Evasion path \u2014 Split-tunnel or local breakout lets traffic skip inspection entirely.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-04",
      "sentence": "A critical business risk. Roaming users off the corporate network are a prime malware entry point when unprotected. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Malware / Drive-by path \u2014 Off-network users browse unprotected once they leave the corporate network.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-05",
      "sentence": "A high business risk. Unfederated tenant logins dodge central MFA and conditional access. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested SSO credentials across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Phishing path \u2014 Local, unfederated logins bypass central identity, MFA and conditional access.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-06",
      "sentence": "A high business risk. Orphaned accounts after staff leave are a well-known standing backdoor. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a tenant-takeover path \u2014 Manual provisioning leaves orphaned accounts and stale access after people leave.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-07",
      "sentence": "A high business risk. A stolen console password alone can take over the SASE tenant. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a tenant-takeover path \u2014 A stolen admin password alone can take over the SASE tenant and disable protection for everyone.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-08",
      "sentence": "A medium business risk. Leaked long-lived API tokens hand attackers programmatic control of the tenant. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a tenant-takeover path \u2014 Broad, long-lived API tokens in scripts or repos give attackers tenant control.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-09",
      "sentence": "A high business risk. Unsanctioned SaaS and shadow IT leak corporate data. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Unmanaged SaaS apps move corporate data outside any control.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-10",
      "sentence": "A high business risk. Sensitive data over-shared in sanctioned SaaS goes unseen without API scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Data already sitting in sanctioned SaaS is never inspected for exposure or malware.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-11",
      "sentence": "A high business risk. Data exfiltration over the web is a leading breach outcome. This has been exploited in the real world \u2014 the MOVEit / Cl0p campaign exfiltrated data on tens of millions of people. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Sensitive data walks out over the web with nothing inspecting the upload.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-12",
      "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Large decryption bypass leaves most of today's HTTPS traffic uninspected.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-13",
      "sentence": "A medium business risk. Without CA trust, decryption fails open or trains users to ignore certificate warnings. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Missing CA trust breaks decryption or pushes users to click through certificate warnings.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-14",
      "sentence": "A medium business risk. Processing regulated data in the wrong region is a direct compliance and legal exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a tenant-takeover path \u2014 Traffic processed in the wrong region breaches data-residency and compliance obligations.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-15",
      "sentence": "A medium business risk. An undefined cloud-outage failure mode can silently drop protection or black-hole all traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Availability path \u2014 An undefined failure mode can silently drop protection or block all traffic during an outage.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SYS-06",
      "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Legacy SSL and TLS below 1.2 are downgradeable and leave inspected sessions open to attack.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SYS-07",
      "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Connections to sites with invalid, expired, or untrusted server certificates reach users during TLS inspection.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SYS-08",
      "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Revoked server certificates are accepted during inspection, masking compromised or impersonating sites.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SYS-09",
      "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 Traffic that cannot be decrypted (unsupported/broken ciphers or custom encryption) bypasses all payload inspection.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SYS-10",
      "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Encrypted Threat path \u2014 HTTPS connections with no Server Name Indication defeat hostname/category evaluation and are a known evasion technique.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    },
    {
      "controlId": "CyQ-SWG-SASE-16",
      "sentence": "A high business risk. Unsanctioned SaaS and shadow IT leak corporate data. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
      "cisoVoice": "Leaves a Data Exfil path \u2014 Personal SaaS instances let users move corporate data to non-corporate accounts.",
      "tech": "SWG",
      "category": "SASE / Cloud Delivery"
    }
  ]
};
