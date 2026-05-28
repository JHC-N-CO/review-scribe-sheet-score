#!/bin/bash

# 빌드
echo "Building React app..."
npm run build

# 서버로 파일 복사
echo "Copying files to server..."
scp -r dist Dockerfile nginx.conf jhc@146.190.96.68:/home/jhc/react-judge-app/

# 서버에서 기존 컨테이너 중지 및 삭제, 새로 빌드 및 실행
echo "Restarting Docker container..."
ssh root@146.190.96.68 "\
  cd /home/jhc/react-judge-app && \
  docker build -t react-judge-app . && \
  docker stop react-judge-app || true && \
  docker rm react-judge-app || true && \
  docker run -d --name react-judge-app -p 8888:80 react-judge-app
"

echo "Deployment completed! Check https://judge.epilepsykorea.org/" 