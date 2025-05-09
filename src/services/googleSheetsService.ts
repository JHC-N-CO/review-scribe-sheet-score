
// This service handles all Google Sheets API interactions

// NOTE: To use this in a production environment, you'll need to:
// 1. Set up a Google Cloud Project
// 2. Enable the Google Sheets API
// 3. Create OAuth credentials or API key
// 4. Set proper authorization scopes

import { toast } from "sonner";

// For development purposes, we're using a mock implementation
// In production, replace with actual Google Sheets API calls

interface TopicData {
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
}

// Mock data simulating Google Sheets structure
const mockSheetData: Record<string, TopicData[]> = {
  "김철수": [
    {
      topicCode: "P-1",
      abstractTitle: "Antiseizure medication adherence in epilepsy in South Korea: National health insurance data analysis",
      presentingAuthor: "Yoonhyuk Jang",
      department: "Neurology",
      organization: "Seoul National University Hospital",
    },
    {
      topicCode: "P-2",
      abstractTitle: "Impact of artificial intelligence on medical diagnosis accuracy",
      presentingAuthor: "Min-Ji Kim",
      department: "Medical Informatics",
      organization: "Yonsei University",
    },
  ],
  "이영희": [
    {
      topicCode: "O-1",
      abstractTitle: "Recent advances in CRISPR gene therapy for rare diseases",
      presentingAuthor: "Joon Park",
      department: "Molecular Biology",
      organization: "KAIST",
    },
    {
      topicCode: "O-2",
      abstractTitle: "Long-term outcomes of laparoscopic versus open surgery for colorectal cancer",
      presentingAuthor: "Sung-Ho Lee",
      department: "Surgery",
      organization: "Seoul National University Hospital",
    },
  ],
  "박지성": [
    {
      topicCode: "P-3",
      abstractTitle: "Effects of probiotics on gut microbiome in patients with inflammatory bowel disease",
      presentingAuthor: "Hye-Jin Cho",
      department: "Gastroenterology",
      organization: "Asan Medical Center",
    },
  ]
};

// Verify if a reviewer exists in the sheet
export const verifyReviewer = async (reviewerName: string): Promise<boolean> => {
  try {
    // In a real implementation, this would check against actual Google Sheets tabs
    // For development, we check against our mock data
    return Object.keys(mockSheetData).includes(reviewerName);
  } catch (error) {
    console.error("Error verifying reviewer:", error);
    toast.error("서버 연결 오류가 발생했습니다. 다시 시도해 주세요.");
    return false;
  }
};

// Get topics assigned to a reviewer
export const getTopicsForReviewer = async (reviewerName: string): Promise<TopicData[]> => {
  try {
    // In a real implementation, this would fetch data from the reviewer's sheet tab
    // For development, we return mock data
    const topics = mockSheetData[reviewerName] || [];
    return topics;
  } catch (error) {
    console.error("Error fetching topics:", error);
    toast.error("데이터를 불러오는데 실패했습니다.");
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
    // Calculate total score
    const totalScore = 
      scores.originalityScore + 
      scores.methodologyScore + 
      scores.conclusionsScore + 
      scores.academicContributionScore;
    
    // In a real implementation, this would update the Google Sheet
    // For development, we update our mock data
    const reviewerTopics = mockSheetData[reviewerName];
    if (!reviewerTopics) return false;
    
    const topicIndex = reviewerTopics.findIndex(topic => topic.topicCode === topicCode);
    if (topicIndex === -1) return false;
    
    reviewerTopics[topicIndex] = {
      ...reviewerTopics[topicIndex],
      ...scores,
      totalScore
    };
    
    console.log("Scores saved successfully:", {
      reviewer: reviewerName,
      topic: topicCode,
      scores: { ...scores, totalScore }
    });
    
    return true;
  } catch (error) {
    console.error("Error saving scores:", error);
    toast.error("점수 저장에 실패했습니다.");
    return false;
  }
};

// Documentation for implementing with real Google Sheets API
/* 
To implement with the actual Google Sheets API:

1. Install the Google API Client Library:
   npm install googleapis

2. Set up authentication (OAuth2 or API Key)
   - For server environments: Use a service account
   - For client-only apps: Use OAuth2 with proper scopes

3. Replace the mock functions with actual API calls:

   // Example for reading data:
   async function getSheetData(spreadsheetId, range) {
     const sheets = google.sheets({ version: 'v4', auth });
     const response = await sheets.spreadsheets.values.get({
       spreadsheetId,
       range,
     });
     return response.data.values;
   }

   // Example for writing data:
   async function updateSheetData(spreadsheetId, range, values) {
     const sheets = google.sheets({ version: 'v4', auth });
     const response = await sheets.spreadsheets.values.update({
       spreadsheetId,
       range,
       valueInputOption: 'USER_ENTERED',
       resource: { values },
     });
     return response;
   }

4. Structure your Google Sheet as follows:
   - Each reviewer has their own tab/sheet with their name
   - Each topic should have rows with the structure matching the TopicData interface
*/
