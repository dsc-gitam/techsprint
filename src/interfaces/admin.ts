export interface Judge {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  assignedTeams: string[];
}

export interface JudgeTeam {
  teamCode: string;
  teamName: string;
  assignedJudges: string[];
}

export interface Participant {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  university: string;
  gender: string;
  displayPicture: string;
  payment_status: string;
}

export interface AdminTeam {
  teamCode: string;
  teamName: string;
  leaderId: string;
  memberIds: string[];
}

export interface Milestone {
  id: string;
  title: string;
  format: string;
  time: string;
  description?: string;
  enabled: boolean;
  createdAt?: Date;
}
