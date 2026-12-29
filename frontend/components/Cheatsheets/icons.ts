import {
  createElement,
  type ComponentType,
  type SVGProps,
} from "react";
import {
  Activity,
  Bug,
  Cloud,
  Cpu,
  Database,
  FileCode2,
  Fingerprint,
  Globe2,
  Layers3,
  LockKeyhole,
  Monitor,
  Network,
  Shield,
  Terminal,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import {
  SiBurpsuite,
  SiBurpsuiteHex,
  SiDocker,
  SiDockerHex,
  SiGit,
  SiGitHex,
  SiGooglecloud,
  SiGooglecloudHex,
  SiKalilinux,
  SiKalilinuxHex,
  SiKubernetes,
  SiKubernetesHex,
  SiMetasploit,
  SiMetasploitHex,
  SiTerraform,
  SiTerraformHex,
  SiWireshark,
  SiWiresharkHex,
} from "@icons-pack/react-simple-icons";
import { FaAws, FaMicrosoft } from "react-icons/fa6";

export const disciplineIcons: Record<string, LucideIcon> = {
  terminal: Terminal,
  monitor: Monitor,
  network: Network,
  shield: Shield,
  cloud: Cloud,
  lock: LockKeyhole,
  globe: Globe2,
  "clipboard-check": Shield,
  database: Database,
  bug: Bug,
  wireless: Wifi,
  ai: Cpu,
  identity: Fingerprint,
  activity: Activity,
  code: FileCode2,
};

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number | string;
};
type IconComponent = ComponentType<IconProps>;

function coloredIcon(Icon: IconComponent, color: string): IconComponent {
  return function ColoredBrandIcon(props) {
    return createElement(Icon, { ...props, color });
  };
}

const technologyBrandIcons: Record<string, IconComponent> = {
  aws: coloredIcon(FaAws, "#FF9900"),
  azure: coloredIcon(FaMicrosoft, "#0078D4"),
  google: coloredIcon(SiGooglecloud, SiGooglecloudHex),
  docker: coloredIcon(SiDocker, SiDockerHex),
  burp: coloredIcon(SiBurpsuite, SiBurpsuiteHex),
  metasploit: coloredIcon(SiMetasploit, SiMetasploitHex),
  git: coloredIcon(SiGit, SiGitHex),
  kubernetes: coloredIcon(SiKubernetes, SiKubernetesHex),
  terraform: coloredIcon(SiTerraform, SiTerraformHex),
  wireshark: coloredIcon(SiWireshark, SiWiresharkHex),
  kali: coloredIcon(SiKalilinux, SiKalilinuxHex),
};

export function getDisciplineIcon(icon: string): LucideIcon {
  return disciplineIcons[icon] ?? Layers3;
}

export function getTechnologyIcon(label: string): IconComponent {
  const name = label.toLowerCase();
  if (/aws|amazon/.test(name)) return technologyBrandIcons.aws;
  if (/azure|entra/.test(name)) return technologyBrandIcons.azure;
  if (/google cloud|\bgcp\b/.test(name)) return technologyBrandIcons.google;
  if (/docker/.test(name)) return technologyBrandIcons.docker;
  if (/burp/.test(name)) return technologyBrandIcons.burp;
  if (/metasploit/.test(name)) return technologyBrandIcons.metasploit;
  if (/^git$|github/.test(name)) return technologyBrandIcons.git;
  if (/kubernetes|\bk8s\b/.test(name)) return technologyBrandIcons.kubernetes;
  if (/terraform/.test(name)) return technologyBrandIcons.terraform;
  if (/wireshark/.test(name)) return technologyBrandIcons.wireshark;
  if (/kali/.test(name)) return technologyBrandIcons.kali;
  if (/aws|azure|cloud|gcp|google/.test(name)) return Cloud;
  if (/network|dns|tcp|vlan|vpn|firewall/.test(name)) return Network;
  if (/linux|ubuntu|debian|rhel|shell|bash/.test(name)) return Terminal;
  if (/windows|powershell|server/.test(name)) return Monitor;
  if (/database|sql|postgres|mysql|redis/.test(name)) return Database;
  if (/identity|iam|auth|kerberos|oauth/.test(name)) return Fingerprint;
  if (/wireless|wifi|wpa|bluetooth/.test(name)) return Wifi;
  if (/kubernetes|container|docker/.test(name)) return Layers3;
  if (/crypto|key|tls|certificate/.test(name)) return LockKeyhole;
  if (/code|api|http|web|git/.test(name)) return FileCode2;
  return Activity;
}
