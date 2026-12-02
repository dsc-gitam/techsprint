export interface LeaderboardTeam {
  teamName: string;
  teamCode: string;
  allottedClassroom?: string;
  totalScore: number;
  milestone_one_score?: any;
  milestone_two_score?: any;
  milestone_three_score?: any;
  milestone_four_score?: any;
  milestone_five_score?: any;
  milestone_six_score?: any;
  milestone_seven_score?: any;
  milestone_eight_score?: any;
  milestone_nine_score?: any;
  milestone_ten_score?: any;
}

export interface TeamScore {
  teamCode: string;
  teamName: string;
  classroom: string;
  milestone1: number;
  milestone2: number;
  milestone3: number;
  milestone4: number;
  milestone5: number;
  milestone6: number;
  milestone7: number;
  milestone8: number;
  milestone9: number;
  milestone10: number;
  totalScore: number;
  rank: number;
}
