<div align="center">

<img src="logo.svg" width="88" height="88" alt="adas3 로고">

# adas3

키캡처럼 생긴 웹 UI 컴포넌트 모음

[컴포넌트](https://adas3-sigma.vercel.app) | [에디터](https://adas3-sigma.vercel.app/editor)

</div>

## 소개

모든 컴포넌트는 면, 테, 받침 세 겹으로 이루어져 있습니다. 빌드 과정 없이 CSS 파일 하나와 스크립트 하나로 씁니다.

- 버튼, 스위치, 체크박스, 라디오, 입력칸처럼 기본 요소로 되는 것은 클래스만 붙입니다.
- 슬라이드바, 수량 조절, 드롭다운, 세그먼트, 로딩은 `<a3-*>` 태그로 씁니다.
- 어두운 화면이 기본이고 `data-a3-theme="light"` 로 밝은 화면을 씁니다. 화면 일부에만 다른 테마를 줄 수도 있습니다.
- 크기와 색은 `--a3-h`, `--a3-r`, `--a3-ring`, `--a3-accent` 같은 CSS 변수로 바꿉니다.

## 쓰는 법

```html
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/fontawesome.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/solid.min.css">
<link rel="stylesheet" href="https://adas3-sigma.vercel.app/adas3.css">
<script src="https://adas3-sigma.vercel.app/adas3.js" defer></script>
```

```html
<button class="a3-btn">확인</button>
<button class="a3-btn a3-btn--dark">취소</button>

<a3-segment value="all" aria-label="상태">
  <button value="all">전체</button>
  <button value="doing">진행 중</button>
  <button value="done">완료</button>
</a3-segment>

<a3-slider value="62" aria-label="밝기"></a3-slider>

<div class="a3-sections">
  <section class="a3-section">첫 칸은 위 모서리가 둥급니다</section>
  <section class="a3-section">8px 간격으로 쌓입니다</section>
</div>

<a3-spinner></a3-spinner>
```

```js
adas3.toast('저장되었습니다');
adas3.setTheme('light');
```

## 에디터

왼쪽에서 컴포넌트를 끌어다 휴대폰이나 PC 화면에 놓고, 오른쪽에서 속성을 고칩니다. 만든 화면은 HTML 로 내보낼 수 있습니다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `adas3.css` | 컴포넌트 모양 |
| `adas3.js` | 태그 컴포넌트, 알림, 대화상자, 테마 |
| `index.html` | 컴포넌트 모음 |
| `editor.html`, `editor.js` | 화면 에디터 |
| `design/` | 컴포넌트 시안 SVG 와 만드는 스크립트 |
