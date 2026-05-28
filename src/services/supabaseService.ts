// This service handles all Google Sheets API interactions for the review page
// Requires Google Sheets API setup in Google Cloud Project with appropriate credentials

import { createClient } from '@supabase/supabase-js';
import { toast } from 'sonner';

// Supabase configuration
const supabaseUrl = "https://xmsswpepuykkwivpyosn.supabase.co";
const supabaseAnonKey = "sb_publishable_i36yd0aGsYpEm9v3_hJ_FQ_gYOIR1Qc";
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const TABLE_NAME = "KES-Judge";

// Topic type for frontend
export interface Topic {
  topicCode: string;
  abstractTitle: string;
  presentingAuthor: string;
  department: string;
  organization: string;
  originalityScore?: number;
  methodologyScore?: number;
  conclusionsScore?: number;
  academicContributionScore?: number;
  totalScore?: number;
  presentationTime?: string;
}

// Verify if a reviewer exists in the table
export const verifyReviewer = async (input: string): Promise<string | false> => {
  try {
    const trimmed = input.trim();
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('judge_name, judge_name_kor, judge_email')
      .or(`judge_email.eq.${trimmed},judge_name.ilike.${trimmed},judge_name_kor.eq.${trimmed}`)
      .limit(1);
    if (error) throw error;
    if (data && data.length > 0) {
      return data[0].judge_name;
    }
    return false;
  } catch (error) {
    console.error('Error verifying reviewer:', error);
    toast.error('서버 연결 오류가 발생했습니다. 다시 시도해 주세요.');
    return false;
  }
};

// Get topics assigned to a reviewer
export const getTopicsForReviewer = async (reviewerName: string): Promise<Topic[]> => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('judge_name', reviewerName.trim());
    if (error) throw error;
    return (data ?? []).map((row: any) => ({
      topicCode: row.topic_code,
      abstractTitle: row.abstract_title,
      presentingAuthor: row.presenting_author,
      department: row.department,
      organization: row.organization,
      originalityScore: row.originality ? Number(row.originality) : undefined,
      methodologyScore: row.methodology ? Number(row.methodology) : undefined,
      conclusionsScore: row.conclusions ? Number(row.conclusions) : undefined,
      academicContributionScore: row.academic_contribution ? Number(row.academic_contribution) : undefined,
      totalScore: row.total_score ? Number(row.total_score) : undefined,
      presentationTime: row.presentation_time || undefined,
    }));
  } catch (error) {
    console.error('Error fetching topics:', error);
    toast.error('데이터를 불러오는데 실패했습니다.');
    return [];
  }
};

// Save scores for a topic
export const saveTopicScores = async (
  reviewerName: string,
  topicCode: string,
  scores: {
    originalityScore: number;
    methodologyScore: number;
    conclusionsScore: number;
    academicContributionScore: number;
  }
): Promise<boolean> => {
  try {
    const totalScore =
      scores.originalityScore +
      scores.methodologyScore +
      scores.conclusionsScore +
      scores.academicContributionScore;
    const { error } = await supabase
      .from(TABLE_NAME)
      .update({
        originality: scores.originalityScore.toString(),
        methodology: scores.methodologyScore.toString(),
        conclusions: scores.conclusionsScore.toString(),
        academic_contribution: scores.academicContributionScore.toString(),
        total_score: totalScore.toString(),
      })
      .eq('topic_code', topicCode)
      .eq('judge_name', reviewerName);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error saving scores:', error);
    toast.error('점수 저장에 실패했습니다.');
    return false;
  }
};

// Update ranks for all topics reviewed by a given reviewer
export const updateRanksForReviewer = async (reviewerName: string) => {
  // 1. 해당 심사자가 심사한 모든 토픽 불러오기
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id, topic_code, total_score')
    .eq('judge_name', reviewerName);

  if (error) {
    console.error('Error fetching topics for ranking:', error);
    return;
  }

  // 2. total_score 내림차순 정렬
  const sorted = (data ?? [])
    .filter(row => row.total_score !== null && row.total_score !== undefined)
    .sort((a, b) => Number(b.total_score) - Number(a.total_score));

  // 3. 순위 매기기 (동점은 순차적 등수)
  for (let i = 0; i < sorted.length; i++) {
    const topic = sorted[i];
    await supabase
      .from(TABLE_NAME)
      .update({ rank: i + 1 })
      .eq('id', topic.id);
  }
};

// Setup Instructions
/*
1. Set up a Google Cloud Project:
   - Create a project in Google Cloud Console
   - Enable the Google Sheets API
   - Create a Service Account and download the credentials JSON

2. Install dependencies:
   npm install googleapis

3. Configure environment variables:
   - Set SPREADSHEET_ID to your Google Sheet ID
   - Add service account credentials to your environment or directly in the code

4. Google Sheet structure:
   - Each reviewer has a tab named after them
   - Columns should be in this order: Topic Code, Abstract Title, Presenting Author, Department, Organization
   - Additional columns for scores: Originality, Methodology, Conclusions, Academic Contribution, Total Score

5. Share the Google Sheet with the service account email

6. Example sheet structure:
   A           B                     C                 D           E             F           G           H           I                   J
   Topic Code  Abstract Title        Presenting Author  Department  Organization  Originality Methodology Conclusions Academic Contribution Total Score
   P-1         Antiseizure...        Yoonhyuk Jang     Neurology   SNU Hospital
*/