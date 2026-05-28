import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getTopicsForReviewer, saveTopicScores, updateRanksForReviewer } from "../services/supabaseService";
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
  presentationTime?: string;
}

const scoreOptions = Array.from({ length: 10 }, (_, i) => i + 1);

const ReviewPage = () => {
  const { currentReviewer, logout } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTopics, setEditingTopics] = useState<{ [topicCode: string]: boolean }>({});
  const [submittedTopics, setSubmittedTopics] = useState<{ [topicCode: string]: boolean }>({});

  useEffect(() => {
    const fetchTopics = async () => {
      if (!currentReviewer) return;
      try {
        const topicsData = await getTopicsForReviewer(currentReviewer);
        setTopics(topicsData);
        // 초기 제출 상태 세팅
        const initialSubmitted: { [topicCode: string]: boolean } = {};
        topicsData.forEach(t => {
          if (t.totalScore !== undefined && t.totalScore !== null) {
            initialSubmitted[t.topicCode] = true;
          }
        });
        setSubmittedTopics(initialSubmitted);
      } catch (error) {
        console.error("Error fetching topics:", error);
        toast.error("주제 목록을 불러오는데 실패했습니다");
      } finally {
        setLoading(false);
      }
    };
    fetchTopics();
  }, [currentReviewer]);

  const handleScoreChange = (topicCode: string, criterion: string, value: number) => {
    setTopics(prevTopics =>
      prevTopics.map(topic =>
        topic.topicCode === topicCode
          ? { ...topic, [criterion]: value }
          : topic
      )
    );
  };

  const handleEdit = (topicCode: string) => {
    setEditingTopics(prev => ({ ...prev, [topicCode]: true }));
    setSubmittedTopics(prev => ({ ...prev, [topicCode]: false }));
    // 점수 입력 UI를 활성화하기 위해 totalScore를 undefined로 만듦
    setTopics(prevTopics =>
      prevTopics.map(topic =>
        topic.topicCode === topicCode
          ? { ...topic, totalScore: undefined }
          : topic
      )
    );
  };

  const handleSubmit = async (topicCode: string) => {
    if (!currentReviewer) return;
    const topic = topics.find(t => t.topicCode === topicCode);
    if (!topic) return;
    if (
      topic.originalityScore == null ||
      topic.methodologyScore == null ||
      topic.conclusionsScore == null ||
      topic.academicContributionScore == null
    ) {
      toast.error("모든 항목에 점수를 입력해주세요");
      return;
    }
    const isLastPending = topics.filter(t => !submittedTopics[t.topicCode]).length === 1;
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
        const totalScore = (
          topic.originalityScore +
          topic.methodologyScore +
          topic.conclusionsScore +
          topic.academicContributionScore
        );
        setTopics(prevTopics =>
          prevTopics.map(t =>
            t.topicCode === topicCode
              ? { ...t, totalScore }
              : t
          )
        );
        setEditingTopics(prev => ({ ...prev, [topicCode]: false })); // 제출완료 후 수정모드 해제
        setSubmittedTopics(prev => ({ ...prev, [topicCode]: true })); // 제출완료 상태로 변경
        await updateRanksForReviewer(currentReviewer);
        fetch("https://n8n.jhcnco.com/webhook/KES_Judge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewer: currentReviewer,
            topicCode: topic.topicCode,
            originalityScore: topic.originalityScore,
            methodologyScore: topic.methodologyScore,
            conclusionsScore: topic.conclusionsScore,
            academicContributionScore: topic.academicContributionScore,
            totalScore: totalScore,
          }),
        }).catch((err) => {
          console.error("n8n webhook error:", err);
        });
        toast.success(`${topic.topicCode} 점수가 저장되었습니다`);
        if (isLastPending) {
          const updatedTopics = await getTopicsForReviewer(currentReviewer);
          const allTopicsSubmitted = updatedTopics.every(
            t => submittedTopics[t.topicCode] || (t.totalScore !== null && t.totalScore !== undefined)
          );
          if (allTopicsSubmitted) {
            setTimeout(() => {
              alert("심사가 완료되었습니다");
              logout();
            }, 1000);
          }
        }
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

  // topicCode의 모든 숫자를 고려하여 정렬
  const extractNumbers = (code: string) => {
    const matches = code.match(/\d+/g);
    if (!matches) return [0];
    return matches.map(num => parseInt(num, 10));
  };

  const sortedTopics = topics.slice().sort((a, b) => {
    const numsA = extractNumbers(a.topicCode);
    const numsB = extractNumbers(b.topicCode);
    
    // 각 숫자를 순서대로 비교
    for (let i = 0; i < Math.max(numsA.length, numsB.length); i++) {
      const numA = numsA[i] || 0;
      const numB = numsB[i] || 0;
      if (numA !== numB) {
        return numA - numB;
      }
    }
    return 0;
  });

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

        {sortedTopics.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-500">심사할 주제가 없습니다</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {sortedTopics.map((topic) => {
              const isEditing = !!editingTopics[topic.topicCode];
              const isSubmitted = !!submittedTopics[topic.topicCode];
              return (
                <Card key={topic.topicCode} className={isSubmitted ? "border-green-300 bg-green-50" : ""}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl font-bold flex items-baseline min-w-0">
                          <span className="mr-2 flex-shrink-0">{topic.topicCode}</span>
                          <span className="font-normal text-gray-700 break-words">{topic.abstractTitle}</span>
                        </CardTitle>
                        <CardDescription className="mt-2">
                          발표자: {topic.presentingAuthor} | 
                          부서: {topic.department} | 
                          소속: {topic.organization}
                        </CardDescription>
                        {topic.presentationTime && (
                          <div className="mt-1 text-sm text-blue-700 font-semibold">
                            발표시간: {topic.presentationTime}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {isSubmitted && (
                          <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm">
                            총점: {topic.totalScore}/40
                          </div>
                        )}
                        <Button variant="outline" size="sm" onClick={() => handleEdit(topic.topicCode)}>
                          수정
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor={`originality-${topic.topicCode}`}>발표 주제의 참신성 (최대 10점)</Label>
                        <Select
                          value={topic.originalityScore?.toString()}
                          onValueChange={(value) => handleScoreChange(topic.topicCode, 'originalityScore', parseInt(value))}
                          disabled={isSubmitted && !isEditing}
                        >
                          <SelectTrigger id={`originality-${topic.topicCode}`}>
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
                        <Label htmlFor={`methodology-${topic.topicCode}`}>연구 방법의 타당성 (최대 10점)</Label>
                        <Select
                          value={topic.methodologyScore?.toString()}
                          onValueChange={(value) => handleScoreChange(topic.topicCode, 'methodologyScore', parseInt(value))}
                          disabled={isSubmitted && !isEditing}
                        >
                          <SelectTrigger id={`methodology-${topic.topicCode}`}>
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
                        <Label htmlFor={`conclusions-${topic.topicCode}`}>결론의 타당성 (최대 10점)</Label>
                        <Select
                          value={topic.conclusionsScore?.toString()}
                          onValueChange={(value) => handleScoreChange(topic.topicCode, 'conclusionsScore', parseInt(value))}
                          disabled={isSubmitted && !isEditing}
                        >
                          <SelectTrigger id={`conclusions-${topic.topicCode}`}>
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
                        <Label htmlFor={`contribution-${topic.topicCode}`}>학문적 기여도 (최대 10점)</Label>
                        <Select
                          value={topic.academicContributionScore?.toString()}
                          onValueChange={(value) => handleScoreChange(topic.topicCode, 'academicContributionScore', parseInt(value))}
                          disabled={isSubmitted && !isEditing}
                        >
                          <SelectTrigger id={`contribution-${topic.topicCode}`}>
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
                      onClick={() => handleSubmit(topic.topicCode)}
                      disabled={
                        isSubmitted && !isEditing ||
                        topic.originalityScore == null ||
                        topic.methodologyScore == null ||
                        topic.conclusionsScore == null ||
                        topic.academicContributionScore == null
                      }
                    >
                      제출완료
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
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
