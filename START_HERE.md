# 친구용 시작 문서 (START_HERE)

이 폴더를 받았다면, 아래 순서대로 하면 이어서 작업할 수 있어요. 어려운 건 없어요!

## 1. 준비물 설치 (한 번만)
- Node.js (LTS 버전): https://nodejs.org
- Git: https://git-scm.com
- 에디터: VS Code 또는 Claude Code

## 2. 내 GitHub에 올리기
1. GitHub에서 **New repository** → 이름 입력(예: `seomkku-app`) → 비워 둔 채로 Create (README 추가 체크 X)
2. 이 폴더에서 터미널을 열고:
```powershell
git init -b main
git config user.name "내 이름"
git config user.email "내 이메일"
git add .
git commit -m "첫 커밋"
git remote add origin https://github.com/내아이디/seomkku-app.git
git push -u origin main
```

## 3. 내 Supabase 만들기
1. https://supabase.com 에서 새 프로젝트 생성
2. SQL Editor에 `supabase/schema.sql` 내용 전체를 붙여넣고 Run
3. Authentication → Providers 에서 Email 켜기
4. Project Settings → API 에서 URL과 anon key 확인

## 4. 키 넣기
```powershell
npm install
copy .env.example .env.local
```
`.env.local`을 열어 값을 채우세요. **이 파일과 키는 절대 GitHub·채팅에 올리지 마세요.**
Gemini 키가 없어도 앱은 "데모" 모드로 돌아가요.

## 5. 실행
```powershell
npm run dev
```
브라우저에서 http://localhost:3000

## 6. 배포 (Vercel)
Vercel에서 GitHub 저장소를 Import → 환경변수(`.env.example`의 이름들)를 Vercel에 입력 → Deploy. 이후 `main`에 push하면 자동 배포돼요.

## 7. 지금 어디까지 했나?
`기획서.md`의 "진행 순서"를 보세요. 현재는 **뼈대 단계**까지 끝났어요.
