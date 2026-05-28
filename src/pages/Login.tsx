import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const Login = () => {
  const [reviewerName, setReviewerName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async () => {
    if (!reviewerName.trim()) {
      return;
    }
    
    setIsLoading(true);
    try {
      await login(reviewerName.trim());
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">발표 심사 시스템</CardTitle>
          <CardDescription className="text-center">
            심사자 이름 (혹은 이메일)을 입력하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">심사자 이름 (혹은 이메일)</Label>
            <Input
              id="name"
              placeholder="이름 (혹은 이메일)을 입력하세요"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            * 입력하신 이름은 시스템상의 이름 (혹은 이메일)과 일치해야 합니다.
          </p>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full" 
            onClick={handleSubmit} 
            disabled={isLoading || !reviewerName.trim()}
          >
            {isLoading ? "확인 중..." : "로그인"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Login;
