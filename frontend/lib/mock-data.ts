import type { Case, Character, CourtroomCharacters, CaseWitness } from './types'

// Default courtroom characters
export const defaultJudge: Character = {
  id: 'judge-1',
  name: 'Hon. Margaret Sullivan',
  role: 'judge',
  title: 'Presiding Judge',
  avatar: '/characters/judge.png',
  voicePitch: 0.9,
  voiceRate: 0.85,
}

export const defaultOpposing: Character = {
  id: 'opposing-1',
  name: 'ADA Victoria Cross',
  role: 'opposing',
  title: 'Assistant District Attorney',
  avatar: '/characters/opposing.png',
  voicePitch: 1.1,
  voiceRate: 1.0,
}

export const defaultBailiff: Character = {
  id: 'bailiff-1',
  name: 'Deputy Marshal Harris',
  role: 'bailiff',
  title: 'Court Bailiff',
  avatar: '/characters/bailiff.png',
  voicePitch: 0.7,
  voiceRate: 0.9,
}

// Create characters for each case
export const caseCharacters: Record<string, CourtroomCharacters> = {
  '1': {
    judge: defaultJudge,
    witness: {
      id: 'witness-1',
      name: 'Officer Sarah Chen',
      role: 'witness',
      title: 'Arresting Officer',
      avatar: '/characters/witness-officer.png',
      voicePitch: 1.2,
      voiceRate: 1.0,
    },
    opposing: defaultOpposing,
    bailiff: defaultBailiff,
  },
  '2': {
    judge: defaultJudge,
    witness: {
      id: 'witness-2',
      name: 'David Morrison',
      role: 'witness',
      title: 'Victim',
      avatar: '/characters/witness-victim.png',
      voicePitch: 1.0,
      voiceRate: 0.95,
    },
    opposing: defaultOpposing,
    bailiff: defaultBailiff,
  },
  '3': {
    judge: defaultJudge,
    witness: {
      id: 'witness-3',
      name: 'Dr. Emily Watson',
      role: 'witness',
      title: 'Emergency Room Physician',
      avatar: '/characters/witness-doctor.png',
      voicePitch: 1.15,
      voiceRate: 0.9,
    },
    opposing: defaultOpposing,
    bailiff: defaultBailiff,
  },
  'daily-challenge': {
    judge: defaultJudge,
    witness: {
      id: 'witness-expert',
      name: 'Dr. Harold Finch',
      role: 'witness',
      title: 'Expert Forensic Psychologist',
      avatar: '/characters/witness-expert.png',
      voicePitch: 0.85,
      voiceRate: 0.8,
    },
    opposing: defaultOpposing,
    bailiff: defaultBailiff,
  },
}

export const mockCases: Case[] = [
  {
    id: '1',
    title: 'State v. Reynolds',
    defendant: 'Marcus Reynolds',
    charges: ['Burglary', 'Criminal Trespass'],
    witness: {
      name: 'Officer Sarah Chen',
      role: 'Arresting Officer',
      hiddenMotive: 'Officer Chen was under pressure to meet arrest quotas and may have cut corners in her investigation.',
      publicStory: 'Chen claims she responded to a neighbor\'s 911 call at 11:45 PM and found the defendant inside the property with a backpack full of electronics.',
      pressurePoints: [
        'Ask about the exact time she arrived vs. when the 911 call was placed — there is a 20-minute gap she cannot explain',
        'Ask whether she tested for fingerprints on the point of entry — she did not',
        'Ask about the neighbor who called 911 — Chen never actually spoke to them directly',
      ],
      priorStatements: [
        'In her initial report, Chen wrote she arrived at "approximately midnight," but dispatch records show she logged arrival at 12:22 AM.',
        'Chen told her sergeant the back door "appeared forced," but the property owner later confirmed the door was already broken before the incident.',
      ],
    },
    summary: 'The defendant is accused of breaking into a residential property on Oak Street on the night of March 15th. The arresting officer will testify about the scene and the arrest.',
    policeReport: 'Officers responded to a 911 call reporting suspicious activity at 742 Oak Street. Upon arrival, Officer Chen observed the rear door ajar and entered the premises. The defendant was found in the living room. A backpack containing two laptops and a tablet was recovered near the defendant.',
    difficulty: 1,
    completed: true,
    locked: false,
  },
  {
    id: '2',
    title: 'State v. Kim',
    defendant: 'Jennifer Kim',
    charges: ['Wire Fraud', 'Identity Theft'],
    witness: {
      name: 'David Morrison',
      role: 'Victim',
      hiddenMotive: 'Morrison exaggerated his losses for an insurance claim and may have shared his credentials willingly.',
      publicStory: 'Morrison claims he discovered unauthorized transactions totaling $47,000 when he checked his bank statement. He says he never shared his login credentials with anyone.',
      pressurePoints: [
        'Ask about his relationship with the defendant — they were college roommates and Morrison owed her money',
        'Ask about the specific transactions — several were to vendors Morrison regularly uses',
        'Ask about his insurance claim filed three days after reporting the fraud',
      ],
      priorStatements: [
        'Morrison initially told police the total was "around $20,000" but his formal statement lists $47,000.',
        'In a text message to a friend (recovered by police), Morrison wrote "she was just supposed to move a little" — suggesting he knew about some transfers.',
      ],
    },
    summary: 'The defendant allegedly used stolen credentials to access financial accounts and transfer funds. The victim will testify about the unauthorized transactions.',
    policeReport: 'Complainant David Morrison reported unauthorized access to his financial accounts. Investigation revealed multiple wire transfers to accounts associated with the defendant. Digital forensics confirmed logins from the defendant\'s IP address.',
    difficulty: 1,
    completed: true,
    locked: false,
  },
  {
    id: '3',
    title: 'State v. Thompson',
    defendant: 'Robert Thompson',
    charges: ['Assault', 'Battery'],
    witness: {
      name: 'Dr. Emily Watson',
      role: 'Emergency Room Physician',
      hiddenMotive: 'Dr. Watson treated the alleged victim hours after the incident and may have misattributed unrelated injuries.',
      publicStory: 'Dr. Watson treated the victim at 3 AM and documented a broken nose, bruised ribs, and facial lacerations consistent with blunt force trauma.',
      pressurePoints: [
        'Ask about the time gap — the altercation was at 10 PM but the victim did not arrive at the ER until 3 AM',
        'Ask whether the injuries could be consistent with a fall rather than an assault',
        'Ask about the victim\'s blood alcohol level — it was 0.24, which could cause falls and impair memory',
      ],
      priorStatements: [
        'In her initial ER notes, Dr. Watson wrote "patient reports falling down stairs" — only later was the narrative changed to assault.',
        'Watson admitted to a colleague that "the injuries could honestly go either way" between a fall and a fight.',
      ],
    },
    summary: 'The defendant is charged with assault following an altercation at a local bar. The ER physician will testify about the victim\'s injuries.',
    policeReport: 'Officers responded to an altercation at Murphy\'s Pub. Multiple witnesses reported a verbal argument between the defendant and the victim. The victim was later treated at County General ER for facial injuries.',
    difficulty: 2,
    completed: false,
    locked: false,
  },
  {
    id: '4',
    title: 'State v. Garcia',
    defendant: 'Maria Garcia',
    charges: ['Embezzlement', 'Money Laundering'],
    witness: {
      name: 'James Mitchell',
      role: 'Forensic Accountant',
      hiddenMotive: 'Mitchell was hired by the company and has a financial incentive to find wrongdoing.',
    },
    summary: 'The defendant, a former CFO, is accused of systematically diverting company funds over three years. Expert witness will explain the financial trail.',
    difficulty: 2,
    completed: false,
    locked: true,
  },
  {
    id: '5',
    title: 'State v. Williams',
    defendant: 'Derek Williams',
    charges: ['Murder in the First Degree'],
    witness: {
      name: 'Detective Frank Rodriguez',
      role: 'Lead Investigator',
      hiddenMotive: 'Rodriguez had a personal vendetta against the defendant from a prior case that was dismissed.',
    },
    summary: 'High-profile homicide case with circumstantial evidence. The lead detective will present the investigation findings and timeline.',
    difficulty: 3,
    completed: false,
    locked: true,
  },
  {
    id: '6',
    title: 'State v. Chen',
    defendant: 'Michael Chen',
    charges: ['Securities Fraud', 'Insider Trading'],
    witness: {
      name: 'Alexandra Price',
      role: 'SEC Investigator',
      hiddenMotive: 'Price is under career pressure to secure a high-profile conviction and may have overstated the evidence.',
    },
    summary: 'Complex securities case involving alleged insider trading at a tech startup. Federal investigator will present evidence of illegal trades.',
    difficulty: 3,
    completed: false,
    locked: true,
  },
]

export const dailyChallenge = {
  title: 'Expert Witness Showdown',
  description: 'Cross-examine a hostile expert witness under time pressure',
  xpReward: 500,
  timeLimit: '15:00',
}

export const dailyChallengeCase: Case = {
  id: 'daily-challenge',
  title: 'Expert Witness Showdown',
  defendant: 'Daily Challenge',
  charges: ['Expert Cross-Examination'],
    witness: {
      name: 'Dr. Harold Finch',
      role: 'Expert Forensic Psychologist',
      hiddenMotive: 'Dr. Finch has been paid handsomely as a prosecution expert and has a track record of always supporting the prosecution theory.',
      publicStory: 'Dr. Finch evaluated the defendant and concluded they show clear signs of premeditation and lack of remorse, based on standardized psychological assessments.',
      pressurePoints: [
        'Ask how many times Dr. Finch has testified for the prosecution vs. defense — he has never testified for the defense',
        'Ask about his fee for this case — he is being paid $15,000 for his evaluation and testimony',
        'Ask about the specific assessment tools used — one of them has been criticized in peer-reviewed literature',
      ],
      priorStatements: [
        'In a prior case (State v. Harris), Dr. Finch used the same assessment tool and reached the opposite conclusion when hired by the defense.',
        'In his published research, Finch wrote that "single-session evaluations are insufficient for reliable conclusions" — yet he only met the defendant once.',
      ],
    },
    summary: 'A hostile expert witness is on the stand. Break down their testimony under time pressure to earn bonus XP.',
    policeReport: 'Expert evaluation requested by the prosecution. Dr. Finch conducted a forensic psychological evaluation of the defendant on March 20th.',
  difficulty: 2,
  completed: false,
  locked: false,
}
