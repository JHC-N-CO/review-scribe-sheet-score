
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getTopicsForReviewer, saveTopicScores } from "../services/googleSheetsService";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import { LogOut } from "lucide-react";

interface Topic {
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

const scoreOptions = Array.from({ length: 10 }, (_, i) => i + 1);

const ReviewPage = () => {
  const { currentReviewer, logout } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopics = async () => {
      if (!currentReviewer) return;
      
      try {
        const topicsData = await getTopicsForReviewer(currentReviewer);
        setTopics(topicsData);
      } catch (error) {
        console.error("Error fetching topics:", error);
        toast.error("주제 목록을 불러오는데 실패했습니다");
      } finally {
        setLoading(false);
      }
    };

    fetchTopics();
  }, [currentReviewer]);

  const handleScoreChange = (topicIndex: number, criterion: string, value: number) => {
    setTopics(prevTopics => {
      const newTopics = [...prevTopics];
      newTopics[topicIndex] = {
        ...newTopics[topicIndex],
        [criterion]: value
      };
      return newTopics;
    });
  };

  const handleSubmit = async (topicIndex: number) => {
    if (!currentReviewer) return;
    
    const topic = topics[topicIndex];
    
    // Check if all scores are set
    if (!topic.originalityScore || 
        !topic.methodologyScore || 
        !topic.conclusionsScore || 
        !topic.academicContributionScore) {
      toast.error("모든 항목에 점수를 입력해주세요");
      return;
    }
    
    try {
      const success = await saveTopicScores(
        currentReviewer,
        topic.topicCode,
        {
          originalityScore: topic.originalityScore,
          methodologyScore: topic.methodologyScore,
          conclusionsScore: topic.conclusionsScore,
          academicContributionScore: topic.academicContributionScore
        }
      );
      
      if (success) {
        // Calculate and update total score
        const totalScore = (
          topic.originalityScore +
          topic.methodologyScore +
          topic.conclusionsScore +
          topic.academicContributionScore
        );
        
        setTopics(prevTopics => {
          const newTopics = [...prevTopics];
          newTopics[topicIndex] = {
            ...newTopics[topicIndex],
            totalScore
          };
          return newTopics;
        });
        
        toast.success(`${topic.topicCode} 점수가 저장되었습니다`);
      } else {
        toast.error("점수 저장에 실패했습니다");
      }
    } catch (error) {
      console.error("Error submitting scores:", error);
      toast.error("점수 제출 중 오류가 발생했습니다");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg">데이터를 불러오는 중...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-5xl mx-auto">
        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">발표 심사 시스템</h1>
            <p className="text-gray-600">심사자: {currentReviewer}</p>
          </div>
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            로그아웃
          </Button>
        </header>

        {topics.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-500">심사할 주제가 없습니다</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {topics.map((topic, index) => (
              <Card key={topic.topicCode} className={topic.totalScore ? "border-green-300 bg-green-50" : ""}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        {topic.topicCode}
                        <span className="text-lg font-normal text-gray-700">
                          {topic.abstractTitle}
                        </span>
                      </CardTitle>
                      <CardDescription className="mt-2">
                        발표자: {topic.presentingAuthor} | 
                        부서: {topic.department} | 
                        소속: {topic.organization}
                      </CardDescription>
                    </div>
                    {topic.totalScore && (
                      <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm">
                        총점: {topic.totalScore}/40
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`originality-${index}`}>발표 주제의 참신성 (최대 10점)</Label>
                      <Select
                        value={topic.originalityScore?.toString()}
                        onValueChange={(value) => handleScoreChange(index, 'originalityScore', parseInt(value))}
                        disabled={!!topic.totalScore}
                      >
                        <SelectTrigger id={`originality-${index}`}>
                          <SelectValue placeholder="점수 선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {scoreOptions.map(score => (
                            <SelectItem key={score} value={score.toString()}>{score} 점</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor={`methodology-${index}`}>연구 방법의 타당성 (최대 10점)</Label>
                      <Select
                        value={topic.methodologyScore?.toString()}
                        onValueChange={(value) => handleScoreChange(index, 'methodologyScore', parseInt(value))}
                        disabled={!!topic.totalScore}
                      >
                        <SelectTrigger id={`methodology-${index}`}>
                          <SelectValue placeholder="점수 선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {scoreOptions.map(score => (
                            <SelectItem key={score} value={score.toString()}>{score} 점</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor={`conclusions-${index}`}>결론의 타당성 (최대 10점)</Label>
                      <Select
                        value={topic.conclusionsScore?.toString()}
                        onValueChange={(value) => handleScoreChange(index, 'conclusionsScore', parseInt(value))}
                        disabled={!!topic.totalScore}
                      >
                        <SelectTrigger id={`conclusions-${index}`}>
                          <SelectValue placeholder="점수 선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {scoreOptions.map(score => (
                            <SelectItem key={score} value={score.toString()}>{score} 점</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor={`contribution-${index}`}>학문적 기여도 (최대 10점)</Label>
                      <Select
                        value={topic.academicContributionScore?.toString()}
                        onValueChange={(value) => handleScoreChange(index, 'academicContributionScore', parseInt(value))}
                        disabled={!!topic.totalScore}
                      >
                        <SelectTrigger id={`contribution-${index}`}>
                          <SelectValue placeholder="점수 선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {scoreOptions.map(score => (
                            <SelectItem key={score} value={score.toString()}>{score} 점</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button 
                    onClick={() => handleSubmit(index)}
                    disabled={!!topic.totalScore || 
                      !topic.originalityScore || 
                      !topic.methodologyScore || 
                      !topic.conclusionsScore || 
                      !topic.academicContributionScore}
                  >
                    {topic.totalScore ? "제출 완료" : "점수 제출"}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-8 bg-white shadow rounded-lg p-4">
          <h2 className="font-bold text-xl mb-2">심사 기준 안내</h2>
          <Separator className="my-2" />
          <div className="space-y-2 text-sm">
            <p><strong>발표 주제의 참신성 (1-10점)</strong>: 연구 주제가 얼마나 새롭고 독창적인지 평가합니다.</p>
            <p><strong>연구 방법의 타당성 (1-10점)</strong>: 사용된 연구 방법이 연구 질문에 적합한지 평가합니다.</p>
            <p><strong>결론의 타당성 (1-10점)</strong>: 도출된 결론이 데이터와 분석을 바탕으로 타당한지 평가합니다.</p>
            <p><strong>학문적 기여도 (1-10점)</strong>: 해당 연구가 학문 분야에 얼마나 기여하는지 평가합니다.</p>
            <p className="text-gray-600 mt-2">* 각 항목은 10점 만점이며, 총점은 40점입니다.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;
