
export interface SubtitleBlock {
  index: number;
  speaker: string;
  text: string;
  startTime: string;
  endTime: string;
}

export interface IntermediateLine {
  speaker: string;
  text: string;
}

export interface ChangeRecord {
  original: string;
  revised: string;
  reason: string;
}

export interface ProcessingResult {
  intermediateScript: IntermediateLine[];
  srtContent: string;
  changes: ChangeRecord[];
}
