# 기타 악보집 앱 작업 안내

클래식 기타 악보를 모아 연습하는 설치형 웹앱이다. GitHub Pages로 제공한다.

## 대화 방식
- 한국어로, 쉬운 말로 짧게 설명한다.
- 확인하지 못한 것은 확인하지 못했다고 말한다.

## 파일
- `index.html` 앱 본체. 여기를 직접 고친다.
- `phone.js` 설치 버튼, 오프라인 등록
- `cloud.js` 구글 로그인, 사진→전자악보 AI 변환(Firebase AI Logic, App Check), Firebase(guitar-score 프로젝트)에 곡 저장. 접근 제한은 Firestore 규칙(콘솔)에서 한다.
- `sw.js` 오프라인 사용. 바깥 라이브러리 목록을 바꾸면 `CACHE` 이름을 올린다.
- `manifest.webmanifest`, `icon-*.png` 설치 정보와 아이콘

## 규칙
- 이 저장소는 공개다. 악보 파일(`.abc`, PDF, 악보 사진, 곡 파일 `.json`)과 개인 정보는 절대 올리지 않는다.
- 저장된 곡의 형식 `{title, composer, book, memo, fav, pages, abc}`를 바꾸지 않는다. 곡은 사용자의 휴대폰 안과, 로그인하면 Firebase `users/{uid}/songs`에 있다. 휴대폰 안의 곡은 지우지 않는다.
- 고친 내용은 `main`에 반영해야 휴대폰 앱에 적용된다. 반영하기 전에 사용자에게 확인한다.
