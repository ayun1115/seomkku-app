# 섬꾸 (seomkku-app)

제주살이 사람들이 찍은 장소 사진으로 **나만의 섬을 꾸미는** 웹앱입니다.

사진 + 메모(기억) → AI가 건물 설계도(JSON) 작성 → 로우폴리 3D 건물 → 내 섬(5×5)에 설치 → 건물을 누르면 기억 카드.

## 기술
Next.js(App Router) · TypeScript · Tailwind · Supabase(로그인·DB·사진) · three.js · Gemini(서버에서만) · Vercel · PWA · vitest · Playwright

## 시작하기
```powershell
npm install
copy .env.example .env.local   # 그리고 값 채우기 (키는 절대 커밋 금지)
npm run dev                    # http://localhost:3000
```

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 배포용 빌드 확인 |
| `npm test` | 단위 테스트 (vitest) |
| `npm run test:e2e` | 화면 테스트 (Playwright, 처음엔 `npx playwright install chromium`) |

## 폴더
- `src/app` 화면 · `src/lib` 공용 로직 · `e2e` 화면 테스트
- `supabase/schema.sql` Supabase 테이블·보안 만드는 SQL
- `docs/QUALITY_LOG.md` AI 건물 품질 평가 기록
- `기획서.md` 기획서

## 환경변수 (이름만. 값은 `.env.local`에)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`(서버 전용), `GEMINI_API_KEY`(서버 전용, 없으면 "데모"), `GEMINI_MODEL`

## 규칙
- 브랜치는 `main` 하나, force push 금지
- 키·토큰은 코드/커밋/로그에 쓰지 않기
- 위치 정보는 동의 후에만 쓰고 서버에 저장하지 않기

## 출처
앱 안의 "출처" 화면에 표기합니다 (기능 구현 단계에서 추가).
