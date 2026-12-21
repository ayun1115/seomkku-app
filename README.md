# 섬꾸 (seomkku-app)

제주살이 사람들이 찍은 장소 사진으로 **나만의 섬을 꾸미는** 웹앱입니다.

사진 + 메모(기억) → AI가 사진 속 건물을 분석해 3D 숫자(덩어리·창문·문)를 작성 → 앱이 로우폴리 3D 건물로 변환 → 내 섬(5×5)에 설치 → 건물을 누르면 기억 카드.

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

## 개발일지

### Day 5 (2026-12-21)
- **한 것:** 이메일 회원가입·비밀번호 설정, 기억 남기기(사진·제목·메모 저장), 사진을 AI가 분석해 로우폴리 3D 건물로 바꾸는 기능(창틀·문틀·처마·지붕 장식, 앞뒤로 튀어나온 구조)을 만들었다.
- **막힌 것:** AI 건물이 사진과 닮지 않았다(서버 바쁨 503, 지붕·굴곡·좌우 반전, 공중에 뜬 간판). 정해진 도형 대신 단면을 쌓는 방식으로 바꾸고 판을 벽에 자동으로 붙였지만, 작은 모델의 한계가 남아 더 큰 모델 시험이 필요하다.
- **AI에게 쓴 핵심 요청:** "사진 속 건물을 미리 정한 도형 조합 없이 지붕·창문·벽·크기를 여러 방면으로 분석해 실제 구조 그대로, 정면 위주(동물의 숲 시점)의 로우폴리 3D로 만들어줘."

## 출처
앱 안의 "출처" 화면에 표기합니다 (기능 구현 단계에서 추가).
