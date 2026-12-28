export type ChallengeCategory = "networking" | "cloud" | "pentest";

export interface Challenge {
  category: ChallengeCategory;
  prompt: string;
  answers: string[];
}

const challenges: Challenge[] = [
  {
    category: "networking",
    prompt: "What is the default port for HTTPS?",
    answers: ["443", "port 443"],
  },
  {
    category: "networking",
    prompt: "Which protocol maps an IPv4 address to a MAC address?",
    answers: ["arp", "address resolution protocol"],
  },
  {
    category: "networking",
    prompt: "At which OSI layer does IP routing primarily occur?",
    answers: ["layer 3", "network layer", "3"],
  },
  {
    category: "networking",
    prompt: "Which protocol is commonly used for secure remote shell access?",
    answers: ["ssh", "secure shell"],
  },
  {
    category: "cloud",
    prompt: "What does IAM stand for?",
    answers: ["identity and access management"],
  },
  {
    category: "cloud",
    prompt: "Which AWS service provides object storage?",
    answers: ["s3", "amazon s3", "simple storage service"],
  },
  {
    category: "cloud",
    prompt: "What is the principle of least ____?",
    answers: ["privilege"],
  },
  {
    category: "cloud",
    prompt: "What is AWS's serverless compute service called?",
    answers: ["lambda", "aws lambda"],
  },
  {
    category: "pentest",
    prompt: "Which tool is commonly used to capture network packets?",
    answers: ["wireshark", "tcpdump"],
  },
  {
    category: "pentest",
    prompt: "Which tool is commonly used to test web applications?",
    answers: ["burp suite"],
  },
  {
    category: "pentest",
    prompt: "What does VAPT stand for?",
    answers: ["vulnerability assessment and penetration testing"],
  },
];

export const INITIAL_CHALLENGE = challenges[0];

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function pickRandomChallenge(): Challenge {
  return challenges[Math.floor(Math.random() * challenges.length)];
}

export function verifyChallenge(challenge: Challenge, userInput: string) {
  const answer = normalize(userInput);
  return Boolean(answer) && challenge.answers.some((accepted) => normalize(accepted) === answer);
}

export function categoryLabel(category: ChallengeCategory) {
  return {
    networking: "NET",
    cloud: "CLOUD",
    pentest: "OFFSEC",
  }[category];
}
