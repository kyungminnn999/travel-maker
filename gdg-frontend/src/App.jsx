import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { quizPhoto } from "./data/travelPhotos.js";
import { preferenceProgress, generationReadiness, isTripOwner } from "./services/generationReadiness.js";
import { readTripConditions, saveTripConditions } from "./services/tripConditions.js";
import MainApp from "./features/main/MainApp.jsx";
import {
  pollGenerationJobUntilComplete,
  startAndPollItineraryGeneration,
} from "./services/aiItinerary";
import {
  isFirebaseConfigured,
  signInWithGoogle,
  signOutFirebase,
  subscribeAuthState,
} from "./services/firebase";
import {
  adaptItineraryDetail,
  budgetLabelToAmount,
  buildPreferenceAnswers,
  derivePreferenceTitle,
  extractPreferenceTags,
  formatLocalDate,
  parseLocalDate,
} from "./services/itineraryAdapter";
import {
  acceptInvitation,
  activateItinerary,
  addItineraryItem,
  createInvitation,
  createTrip,
  deleteItineraryItem,
  getGenerationJobs,
  getItineraries,
  getItineraryDetail,
  getMyInvitations,
  getMyPreferenceProfile,
  getMyTrips,
  getSentInvitations,
  getTripDetail,
  loginWithGoogle,
  rejectInvitation,
  saveMyPreferenceProfile,
  searchPlaces,
  updateItineraryItem,
  updateMyProfile,
} from "./services/travelApi";

const asset = (name) => `${import.meta.env.BASE_URL}assets/${name}.png`;
const japanLight = asset("japan-light");
const japanDark = asset("japan-dark");
const logoPurple = asset("logo-purple");
const logoWhite = asset("logo-white");
const travelMakerTitle = asset("travel-maker-title");
const googleLogo = asset("google-logo");
const onboarding01 = asset("onboarding-01");
const onboarding02 = asset("onboarding-02");
const onboarding03 = asset("onboarding-03");
const loadingIcon = asset("loading-icon");
const detailIntroIcon = asset("detail-intro-icon");
const calendarConfirmIcon = asset("calendar-confirm-icon");
const companionIcon = asset("companion-icon");
const transportIcon = asset("transport-icon");
const budgetIcon = asset("budget-icon");
const tempoIcon = asset("tempo-icon");
const inviteIcon = asset("invite-icon");
const inviteSentIcon = asset("invite-sent-icon");
const waitingHourglass = asset("waiting-hourglass");
const scheduleCompleteCircle = asset("schedule-complete-circle");
const scheduleCompleteCheck = asset("schedule-complete-check");

const mountainPhoto = quizPhoto("mountain");
const campingPhoto = quizPhoto("camping");
const beachPhoto = quizPhoto("beach");
const cityPhoto = quizPhoto("city");
const landmarkPhoto = quizPhoto("landmark");
const heritagePhoto = quizPhoto("heritage");
const naturePhoto = quizPhoto("nature");
const islandPhoto = quizPhoto("island");
const exhibitionPhoto = quizPhoto("exhibition");
const trekkingPhoto = quizPhoto("trekking");
const locationPhoto = quizPhoto("location");
const nightViewPhoto = quizPhoto("night-view");
const localFoodPhoto = quizPhoto("local-food");
const fineDiningPhoto = quizPhoto("fine-dining");
const cafePhoto = quizPhoto("cafe");
const marketFoodPhoto = quizPhoto("market-food");
const localPubPhoto = quizPhoto("local-pub");
const wineBarPhoto = quizPhoto("wine-bar");
const localRestaurantPhoto = quizPhoto("local-restaurant");
const nightMarketPhoto = quizPhoto("night-market");
const campgroundPhoto = quizPhoto("campground");
const hotelPhoto = quizPhoto("hotel");
const guesthousePhoto = quizPhoto("guesthouse");
const budgetStayPhoto = quizPhoto("budget-stay");
const localFestivalPhoto = quizPhoto("local-festival");
const craftPhoto = quizPhoto("craft");
const extremeSportsPhoto = quizPhoto("extreme-sports");
const farmExperiencePhoto = quizPhoto("farm-experience");
const shoppingPhoto = quizPhoto("shopping");
const performancePhoto = quizPhoto("performance");
const waterPlayPhoto = quizPhoto("water-play");
const alleyWalkPhoto = quizPhoto("alley-walk");
const meditationPhoto = quizPhoto("meditation");
const hotSpringPhoto = quizPhoto("hot-spring");
const animalPhoto = quizPhoto("animal");
const amusementPhoto = quizPhoto("amusement");

const SPLASH_DURATION = 600;
const TRANSITION_DURATION = 900;
const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);

const introSlides = [
  "가고 싶은 곳도, 하고 싶은 것도 서로 다른 우리.\n여행 계획부터 고민되셨나요?",
  "마음에 드는 사진을 선택하고, 동행자와 서로의 여행\n취향을 비교해 보세요.",
  "AI가 우리 모두의 취향을 고려해 함께 즐길 수 있는\n일본 여행 일정을 추천해 드려요.",
];

const introImages = [onboarding01, onboarding02, onboarding03];
const firstQuizImages = [mountainPhoto, campingPhoto, beachPhoto, cityPhoto];
const secondQuizImages = [landmarkPhoto, heritagePhoto, naturePhoto, islandPhoto];
const thirdQuizImages = [exhibitionPhoto, trekkingPhoto, locationPhoto, nightViewPhoto];
const fourthQuizImages = [localFoodPhoto, fineDiningPhoto, cafePhoto, marketFoodPhoto];
const fifthQuizImages = [localPubPhoto, wineBarPhoto, localRestaurantPhoto, nightMarketPhoto];
const sixthQuizImages = [campgroundPhoto, hotelPhoto, guesthousePhoto, budgetStayPhoto];
const seventhQuizImages = [localFestivalPhoto, craftPhoto, extremeSportsPhoto, farmExperiencePhoto];
const eighthQuizImages = [shoppingPhoto, performancePhoto, waterPlayPhoto, alleyWalkPhoto];
const ninthQuizImages = [meditationPhoto, hotSpringPhoto, animalPhoto, amusementPhoto];
const quizImageSets = [
  firstQuizImages,
  secondQuizImages,
  thirdQuizImages,
  fourthQuizImages,
  fifthQuizImages,
  sixthQuizImages,
  seventhQuizImages,
  eighthQuizImages,
  ninthQuizImages,
];
const TOTAL_QUIZ_STEPS = 9;

const getDisplayName = (user) => {
  const profileName = (user?.nickname ?? user?.name)?.trim();
  if (profileName) return profileName;

  const emailName = user?.email?.split("@")[0]?.trim();
  return emailName || "여행자";
};

const quizQuestions = [
  ["어떤 여행지가\n가장 끌리나요?", ["산", "캠핑", "바다", "도심"]],
  ["여행 중 어떤 장소에\n가보고 싶나요?", ["랜드마크", "유적지", "자연경관", "섬"]],
  ["여행에서 어떤 시간을\n보내고 싶나요?", ["전시관람", "트레킹·등산", "촬영지 탐방", "야경"]],
  ["여행 중 먹거리를\n어떻게 즐기고 싶나요?", ["로컬 음식", "파인다이닝", "카페 투어", "시장 먹거리"]],
  ["여행지에서 저녁을\n어떻게 보내고 싶나요?", ["로컬 술집", "와인바", "로컬 식당", "야시장"]],
  ["여행 중 어떤 숙소에\n머물고 싶나요?", ["캠핑장", "호텔·리조트", "게스트하우스", "가성비 숙소"]],
  ["새로운 경험을 한다면\n무엇을 해보고 싶나요?", ["지역 축제", "공예 만들기", "익스트림 스포츠", "농촌 체험"]],
  ["여행 중 자유 시간이 생기면\n무엇을 하고 싶나요?", ["쇼핑", "공연 관람", "물놀이", "골목 산책"]],
  ["여행 중 몸과 마음을 어떻게\n쉬게 하고 싶나요?", ["명상·리트릿", "온천·스파", "동물 교감", "놀이시설"]],
];

function TravelMakerLogo({ variant, className }) {
  return <img className={className} src={variant === "white" ? logoWhite : logoPurple} alt="Travel Maker" />;
}

function ScreenFrame({ children }) {
  return <div className="app-viewport"><div className="phone-frame">{children}</div></div>;
}

function RoundNext({ onClick, label = "다음 화면" }) {
  return <button className="round-next" type="button" onClick={onClick} aria-label={label}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M2 10h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>;
}

function SplashScreen() {
  return <main className="phone-screen splash-screen"><TravelMakerLogo variant="purple" className="splash-logo" /></main>;
}

function LogoTransitionScreen() {
  return (
    <main className="phone-screen transition-screen" aria-label="로그인 화면으로 전환 중">
      <div className="transition-logo" aria-hidden="true">
        <TravelMakerLogo variant="purple" className="transition-logo-image transition-logo-purple" />
        <TravelMakerLogo variant="white" className="transition-logo-image transition-logo-white" />
      </div>
    </main>
  );
}

function LoginScreen({ onContinue, isLoading, errorMessage }) {
  return (
    <main className="phone-screen login-screen">
      <section className="brand-block">
        <TravelMakerLogo variant="white" className="brand-logo" />
        <h1><img src={travelMakerTitle} alt="TRAVEL MAKER" /></h1>
        <p>서로 다른 취향을 맞춰, 함께 좋아할 여행으로.</p>
      </section>
      <img className="japan-landscape" src={japanLight} alt="" />
      {errorMessage && (
        <p className="login-error-banner" role="alert">
          {errorMessage}
        </p>
      )}
      <button className="google-login" type="button" onClick={onContinue} disabled={isLoading}>
        <img className="google-mark" src={googleLogo} alt="" />
        <span>{isLoading ? "로그인 중..." : "Google 계정으로 로그인하기"}</span>
      </button>
    </main>
  );
}

function WelcomeScreen({ displayName, onNext }) {
  return (
    <main className="phone-screen welcome-screen">
      <h1 className="welcome-greeting"><strong>{displayName}님</strong>, 반가워요!</h1>
      <h2 className="welcome-question">일본 여행을<br />준비하고 계시는군요?</h2>
      <p className="welcome-description">TRAVEL MAKER는<br />동행자와의 여행 취향을 분석해<br />모두가 만족할 수 있는<br />일본 여행 일정을 추천하는 서비스에요.</p>
      <img className="welcome-landscape" src={japanDark} alt="" />
      <RoundNext onClick={onNext} />
    </main>
  );
}

function IntroScreen({ index, onNext }) {
  const isLast = index === introSlides.length - 1;
  return (
    <main className="phone-screen intro-screen">
      <img
        className={"intro-image intro-image-" + index}
        src={introImages[index]}
        alt=""
      />
      <p className="intro-copy">{introSlides[index]}</p>
      <div className="slide-dots">{introSlides.map((_, dot) => <i key={dot} className={dot === index ? "active" : ""} />)}</div>
      {isLast ? <button className="quiz-start" type="button" onClick={onNext}>퀴즈 시작 <span>→</span></button> : <RoundNext onClick={onNext} />}
    </main>
  );
}

function LoadingScreen({ message = "여행 취향을 준비하고 있어요" }) {
  return (
    <main className="phone-screen loading-screen" aria-live="polite">
      <div className="loading-logo-wrap"><img className="loading-icon" src={loadingIcon} alt="" /></div>
      <p>{message}</p>
      <div className="loading-dots"><i /><i /><i /></div>
    </main>
  );
}

function DetailIntroScreen({ onNext }) {
  return (
    <main className="phone-screen detail-intro-screen">
      <img className="detail-intro-icon" src={detailIntroIcon} alt="여행 가방" />
      <h1>거의 다 왔어요!</h1>
      <p>여행자님의 세부 여행정보를<br />조사할게요.</p>
      <button className="detail-intro-action" type="button" onClick={onNext}>세부 정보 입력</button>
    </main>
  );
}

function QuizScreen({ step, selected, onSelect, onBackAction, backLabel, onNext, isSaving, errorMessage }) {
  const [question, options] = quizQuestions[step];
  const selectedOptions = selected ?? [];
  return (
    <main className="phone-screen quiz-screen">
      <div className="progress"><span style={{ width: `${((step + 1) / TOTAL_QUIZ_STEPS) * 100}%` }} /></div>
      <h1>{question}</h1>
      <p className="quiz-help">마음에 드는 사진들을 선택해주세요.</p>
      <div className="quiz-grid">
        {options.map((option, index) => (
          <button
            className={selectedOptions.includes(index) ? "quiz-card selected" : "quiz-card"}
            type="button"
            key={option}
            aria-pressed={selectedOptions.includes(index)}
            onClick={() => onSelect(index)}
          >
            <img
              className="quiz-art"
              src={quizImageSets[step][index]}
              loading="lazy"
              decoding="async"
              alt={`${option} 선택 이미지`}
            />
            <strong>{option}</strong>
          </button>
        ))}
      </div>
      {errorMessage && <p className="api-error-banner" role="alert">{errorMessage}</p>}
      <div className="quiz-actions">
        <button type="button" className="secondary-action" onClick={onBackAction} disabled={isSaving}>
          {backLabel}
        </button>
        <button type="button" className="primary-action" onClick={onNext} disabled={selectedOptions.length === 0 || isSaving}>
          {isSaving ? "저장 중..." : step === quizQuestions.length - 1 ? "다음 단계" : "다음 질문"}
        </button>
      </div>
    </main>
  );
}

function CalendarScreen({ onNext }) {
  const today = TODAY;
  const [visibleMonth, setVisibleMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const { year, month } = visibleMonth;
  const firstWeekday = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  const days = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: lastDate }, (_, index) => index + 1),
  ];

  const moveMonth = (offset) => {
    const next = new Date(year, month + offset, 1);
    setVisibleMonth({ year: next.getFullYear(), month: next.getMonth() });
  };

  const selectDate = (day) => {
    const picked = new Date(year, month, day);
    if (picked < today) return;
    if (!startDate || endDate || picked < startDate) {
      setStartDate(picked);
      setEndDate(null);
      return;
    }
    setEndDate(picked);
  };

  const getDayClass = (day) => {
    if (!day) return "";
    const date = new Date(year, month, day);
    const isPast = date < today;
    const isStart = startDate && date.getTime() === startDate.getTime();
    const isEnd = endDate && date.getTime() === endDate.getTime();
    const isBetween = startDate && endDate && date > startDate && date < endDate;
    const isPendingStart = isStart && !endDate;
    return [isPast ? "past-date" : "", isBetween ? "in-range" : "", isStart ? "range-start" : "", isEnd ? "range-end" : "", isPendingStart ? "single-date" : ""].filter(Boolean).join(" ");
  };

  const formatDate = (date) => date
    ? `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}`
    : "날짜를 선택해주세요";

  return (
    <main className="phone-screen form-screen">
      <h1>여행 일정을 알려주세요.</h1>
      <div className="calendar">
        <header>
          <button type="button" onClick={() => moveMonth(-1)} aria-label="이전 달">‹</button>
          <strong>{year}년 {month + 1}월</strong>
          <button type="button" onClick={() => moveMonth(1)} aria-label="다음 달">›</button>
        </header>
        <div className="week">{["일", "월", "화", "수", "목", "금", "토"].map((day) => <b key={day}>{day}</b>)}</div>
        <div className="days">
          {days.map((day, index) => day
            ? <button type="button" className={getDayClass(day)} disabled={new Date(year, month, day) < today} onClick={() => selectDate(day)} key={`${year}-${month}-${day}`}>{day}</button>
            : <span key={`blank-${index}`} />
          )}
        </div>
      </div>
      <p className="date-range" aria-live="polite">
        {startDate ? `${formatDate(startDate)} — ${endDate ? formatDate(endDate) : "종료일 선택"}` : "여행 시작일과 종료일을 선택해주세요"}
      </p>
      <div className="calendar-confirm-actions">
        <button className="calendar-confirm" type="button" onClick={() => onNext(startDate, endDate)} disabled={!startDate || !endDate}>
          일정 확정하기
        </button>
      </div>
    </main>
  );
}

function CalendarConfirmScreen({ dates, onEdit, onNext }) {
  const formatConfirmedDate = (date) => `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}`;

  return (
    <main className="phone-screen calendar-confirm-screen">
      <img src={calendarConfirmIcon} alt="달력과 시계" />
      <h1>여행 일정을 확인했어요!</h1>
      <p>{formatConfirmedDate(dates.start)} -{formatConfirmedDate(dates.end)}</p>
      <div className="calendar-confirm-actions">
        <button type="button" className="calendar-edit" onClick={onEdit}>수정하기</button>
        <button type="button" className="calendar-next" onClick={onNext}>다음 질문</button>
      </div>
    </main>
  );
}

function ChoiceScreen({ type, initialValue, onNext }) {
  const companion = type === "companion";
  const options = companion ? ["혼자", "연인", "가족", "친구", "동료"] : ["대중교통", "도보", "기차", "비행기", "렌트카"];
  const initialIndex = Math.max(0, options.indexOf(initialValue));
  const [choice, setChoice] = useState(initialIndex);

  return (
    <main className={`phone-screen choice-screen ${companion ? "companion-screen" : "transport-screen"}`}>
      {companion
        ? <img className="companion-icon" src={companionIcon} alt="함께 여행하는 사람들" />
        : <img className="transport-icon" src={transportIcon} alt="비행기, 버스와 기차" />}
      <h1>{companion ? "누구와 함께 떠나시나요?" : "어떤 교통수단을\n이용하시나요?"}</h1>
      <div className="choice-pills">
        {options.map((item, index) => (
          <button type="button" className={choice === index ? "active" : ""} onClick={() => setChoice(index)} key={item}>
            {item}
          </button>
        ))}
      </div>
      <button className="wide-action" type="button" onClick={() => onNext(options[choice])}>다음 질문</button>
    </main>
  );
}

function BudgetScreen({ initialValue, onNext }) {
  const options = ["50만원 이하", "50만원-100만원", "100만원-200만원", "200만원-300만원", "300만원 이상"];
  const initialIndex = Math.max(0, options.indexOf(initialValue));
  const [choice, setChoice] = useState(initialIndex);

  return (
    <main className="phone-screen choice-screen budget-screen">
      <img className="budget-icon" src={budgetIcon} alt="지갑과 동전" />
      <h1>여행 예산은<br />어느정도인가요?</h1>
      <div className="choice-pills budget-pills">
        {options.map((item, index) => (
          <button
            type="button"
            className={choice === index ? "active" : ""}
            aria-pressed={choice === index}
            onClick={() => setChoice(index)}
            key={item}
          >
            {item}
          </button>
        ))}
      </div>
      <button className="wide-action" type="button" onClick={() => onNext(options[choice])}>다음 질문</button>
    </main>
  );
}

function TempoScreen({ initialValue, onNext }) {
  const options = ["여유", "조금 여유", "적당히", "조금 바쁨", "바쁨"];
  const foundIndex = options.indexOf(initialValue);
  const [tempo, setTempo] = useState(foundIndex >= 0 ? foundIndex : 2);

  return (
    <main className="phone-screen tempo-screen">
      <img className="tempo-icon" src={tempoIcon} alt="여행 템포를 나타내는 메트로놈" />
      <h1>여행은 어떤 템포로<br />즐기고 싶으신가요?</h1>
      <div className="tempo-picker">
        <div className="tempo-options" role="radiogroup" aria-label="여행 일정 템포">
          {options.map((option, index) => (
            <button
              type="button"
              className={tempo === index ? "active" : ""}
              role="radio"
              aria-checked={tempo === index}
              onClick={() => setTempo(index)}
              key={option}
            >
              <span className="tempo-dot" />
              <span className="tempo-label">{option}</span>
            </button>
          ))}
        </div>
      </div>
      <button className="wide-action" type="button" onClick={() => onNext(options[tempo])}>내 여행 취향 확인하기</button>
    </main>
  );
}

function CompleteScreen({ displayName, onRetry, onCreate, isCreating, errorMessage }) {
  return (
    <main className="phone-screen complete-screen">
      <div className="analysis-complete-badge" aria-hidden="true">
        <span className="analysis-complete-badge-content"><svg width="25" height="25" viewBox="0 0 25 25" aria-hidden="true"><circle cx="12.5" cy="12.5" r="12.5" fill="currentColor" /><path d="m6 13 4 4 8-8" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>취향 분석 완료</span>
      </div>
      <h1 className="complete-message">{displayName}님의 취향 조사가<br />완료 되었어요!</h1>
      {errorMessage && <p className="api-error-banner complete-error" role="alert">{errorMessage}</p>}
      <div className="complete-actions">
        <button type="button" className="complete-retry" onClick={onRetry} disabled={isCreating}>취향 분석 다시하기</button>
        <button type="button" className="complete-create" onClick={onCreate} disabled={isCreating}>
          {isCreating ? "여행 생성 중..." : "이 취향으로 여행 일정 생성하기"}
        </button>
      </div>
    </main>
  );
}

function InviteScreen({ onSend, onBack, isSending, errorMessage }) {
  const [emails, setEmails] = useState([""]);

  const updateEmail = (index, value) => {
    setEmails((current) => current.map((email, emailIndex) => emailIndex === index ? value : email));
  };

  const addCompanion = () => {
    setEmails((current) => current.length < 8 ? [...current, ""] : current);
  };

  const validEmails = emails.map((email) => email.trim()).filter((email) => email.includes("@"));

  return (
    <main className="phone-screen invite-screen">
      <img className="invite-icon" src={inviteIcon} alt="초대 링크가 담긴 편지" />
      <h1>함께 여행 할 친구를<br />초대해보세요.</h1>
      <div className="invite-form">
        <label>동행인 이메일</label>
        <div className="invite-email-list">
          {emails.map((email, index) => (
            <div className="invite-email-field" key={index}>
              <span aria-hidden="true">✉</span>
              <input
                type="email"
                value={email}
                placeholder="example@gmail.com"
                aria-label={`동행인 이메일 ${index + 1}`}
                onChange={(event) => updateEmail(index, event.target.value)}
              />
            </div>
          ))}
        </div>
        {errorMessage && <p className="api-error-banner" role="alert">{errorMessage}</p>}
      </div>
      <div className="calendar-confirm-actions">
        <button className="calendar-edit" type="button" onClick={addCompanion} disabled={emails.length >= 8 || isSending}>
          다른 동행인 추가하기
        </button>
        <button className="calendar-next" type="button" onClick={() => onSend(validEmails)} disabled={isSending}>
          {isSending ? "초대 전송 중..." : validEmails.length > 0 ? "초대 보내기" : "혼자 진행하기"}
        </button>
        {onBack && (
          <button className="invite-skip-link" type="button" onClick={onBack} disabled={isSending}>
            이전으로 돌아가기
          </button>
        )}
      </div>
    </main>
  );
}

function InviteSentScreen({ invitation, displayName, dates, onDecline, onAccept, isProcessing, errorMessage }) {
  const formatTripDates = () => {
    if (invitation?.start_date && invitation?.end_date) {
      const start = parseLocalDate(invitation.start_date);
      const end = parseLocalDate(invitation.end_date);
      if (start && end) {
        return `${start.getFullYear()}.${start.getMonth() + 1}.${start.getDate()}-${end.getMonth() + 1}.${end.getDate()}`;
      }
    }
    if (!dates?.start || !dates?.end) return "2026.11.3-11.5";
    const start = dates.start;
    const end = dates.end;
    return `${start.getFullYear()}.${start.getMonth() + 1}.${start.getDate()}-${end.getMonth() + 1}.${end.getDate()}`;
  };

  const destinationLabel = invitation?.destination || "일본";
  const headingTitle = invitation?.trip_title
    ? <><strong>{invitation.trip_title}</strong>에<br />초대되었어요.</>
    : <>{displayName}님이<br />여행에 초대했어요.</>;

  return (
    <main className="phone-screen invite-sent-screen">
      <img className="invite-sent-icon" src={inviteSentIcon} alt="함께 여행을 준비하는 두 사람" />
      <h1>{headingTitle}</h1>
      <div className="invite-trip-summary">
        <div className="trip-summary-item">
          <span className="trip-summary-symbol luggage-symbol" aria-hidden="true" />
          <div><small>여행지역</small><strong>{destinationLabel}</strong></div>
        </div>
        <div className="trip-summary-divider" />
        <div className="trip-summary-item">
          <span className="trip-summary-symbol calendar-symbol" aria-hidden="true" />
          <div><small>여행일정</small><strong>{formatTripDates()}</strong></div>
        </div>
      </div>
      {errorMessage && <p className="api-error-banner invite-error" role="alert">{errorMessage}</p>}
      <div className="invite-response-actions">
        <button type="button" className="secondary-action" onClick={onDecline} disabled={isProcessing}>거절하기</button>
        <button type="button" className="primary-action" onClick={onAccept} disabled={isProcessing}>
          {isProcessing ? "처리 중..." : "수락하기"}
        </button>
      </div>
    </main>
  );
}

function CompanionWaitingScreen({ participants, onAllComplete, onGenerateNow, onAddInvite, canGenerateNow, autoStart, waitingForHost, errorMessage }) {
  useEffect(() => {
    if (!autoStart || !canGenerateNow) return undefined;

    const timer = window.setTimeout(onAllComplete, 900);
    return () => window.clearTimeout(timer);
  }, [autoStart, canGenerateNow, onAllComplete]);

  const statusText = (status) => {
    if (status === "complete") return "완료";
    if (status === "invite") return "수락 대기";
    return "진행중";
  };

  return (
    <main className="phone-screen companion-waiting-screen">
      <img className="waiting-hourglass" src={waitingHourglass} alt="모래시계" />
      <h1>{waitingForHost ? <>방장이 일정을<br />준비하고 있어요.</> : <>친구들의 취향 조사를<br />기다리고 있어요.</>}</h1>
      {errorMessage && <p className="api-error-banner" role="alert">{errorMessage}</p>}
      <div className="participant-list" aria-label="동행인 취향 조사 현황">
        {participants.map((participant) => {
          const isComplete = participant.status === "complete";
          return (
            <div className="participant-row" key={participant.id}>
              {participant.avatar
                ? <img className="participant-avatar" src={participant.avatar} alt="" />
                : <span className="participant-avatar participant-avatar-placeholder" aria-hidden="true"><i /></span>}
              <span className="participant-name">{participant.name}</span>
              <strong className={isComplete ? "status-complete" : "status-progress"}>{statusText(participant.status)}</strong>
              <span className={`participant-status-icon ${isComplete ? "complete" : "progress"}`} aria-hidden="true">{isComplete ? "✓" : "⌄"}</span>
            </div>
          );
        })}
      </div>
      <div className="waiting-manual-actions">
        {canGenerateNow && (
          <button type="button" className="waiting-generate-button" onClick={onGenerateNow}>
            현재 참여자로 일정 생성하기
          </button>
        )}
        {onAddInvite && (
          <button type="button" className="waiting-invite-button" onClick={onAddInvite}>
            동행자 추가 초대
          </button>
        )}
      </div>
    </main>
  );
}

const aiLoadingSteps = ["여행자 취향 분석 중", "일정 조율 및 최적화 중", "맞춤 여행 일정 생성 중"];

function AiScheduleLoadingScreen({ jobStatus, isCompleted, errorMessage, onRetry, onBack, onComplete }) {
  const [fallbackStage, setFallbackStage] = useState(0);

  useEffect(() => {
    if (isCompleted || errorMessage) return undefined;
    const timers = [
      window.setTimeout(() => setFallbackStage(1), 2200),
      window.setTimeout(() => setFallbackStage(2), 5000),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isCompleted, errorMessage]);

  const stage = useMemo(() => {
    if (isCompleted || jobStatus?.status === "COMPLETED") return 3;
    if (jobStatus?.status === "RUNNING") {
      if ((jobStatus.progress_percent ?? 0) >= 60) return 2;
      return Math.max(1, fallbackStage);
    }
    return fallbackStage;
  }, [isCompleted, jobStatus, fallbackStage]);

  useEffect(() => {
    if (stage !== 3 || errorMessage) return undefined;
    const timer = window.setTimeout(onComplete, 1400);
    return () => window.clearTimeout(timer);
  }, [stage, errorMessage, onComplete]);

  if (errorMessage) {
    return (
      <main className="phone-screen ai-loading-screen ai-error-screen" aria-live="polite">
        <img src={asset("ai-schedule-loading")} width="163" height="193" alt="" />
        <h1>일정을 만들지 못했어요</h1>
        <p className="ai-error-message">{errorMessage}</p>
        <div className="calendar-confirm-actions">
          <button type="button" className="calendar-edit" onClick={onBack}>대기 화면으로</button>
          <button type="button" className="calendar-next" onClick={onRetry}>다시 시도하기</button>
        </div>
      </main>
    );
  }

  if (stage === 3) {
    return (
      <main className="phone-screen ai-complete-screen" aria-live="polite">
        <div className="ai-complete-check" aria-hidden="true">
          <img className="ai-complete-circle" src={scheduleCompleteCircle} alt="" />
          <img className="ai-complete-mark" src={scheduleCompleteCheck} alt="" />
        </div>
        <h1>일정 준비 완료!</h1>
      </main>
    );
  }

  return (
    <main className="phone-screen ai-loading-screen" aria-live="polite">
      <img src={asset("ai-schedule-loading")} width="163" height="193" alt="" />
      <h1 key={stage}>{aiLoadingSteps[stage]}</h1>
    </main>
  );
}

const defaultRouteMap = {
  markers: [
    { id: "sensoji", label: "센소지", x: 22, y: 15 },
    { id: "kappabashi", label: "갓파바시", x: 12, y: 52 },
    { id: "sumida", label: "스미다 공원", x: 79, y: 57 },
    { id: "azumabashi", label: "아즈마바시", x: 46, y: 86 },
  ],
  routes: [
    { id: "group-one", label: "나 · 동행자 1 경로", type: "solid", points: "22,15 20,35 12,52 13,72 46,86" },
    { id: "group-two", label: "동행자 2 경로", type: "dashed", points: "12,52 39,59 44,73 46,86 79,57" },
  ],
  meetingPoint: { x: 46, y: 86, label: "다시 만나는 장소" },
};

function ScheduleDetailHeader({ dayIndex, date, destination = "도쿄", onBack }) {
  const dateLabel = date ? `${date.getMonth() + 1}월 ${date.getDate()}일` : "11월 3일";
  return (
    <>
      <header className="place-detail-header">
        <button type="button" onClick={onBack} aria-label="DAY 일정으로 돌아가기"><svg width="9" height="17" viewBox="0 0 9 17" fill="none" aria-hidden="true"><path d="M8 1 1 8.5 8 16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <h1>일정 상세</h1>
      </header>
      <p className="place-day-meta"><strong>Day {dayIndex + 1}</strong><span aria-hidden="true" />{dateLabel} · {destination}</p>
    </>
  );
}

function RouteMapScreen({ dayIndex, date, destination, mapData = defaultRouteMap, onBack }) {
  const markers = mapData?.markers ?? [];
  const routes = mapData?.routes ?? [];
  const meetingPoint = mapData?.meetingPoint ?? null;
  const mapImage = mapData?.imageUrl ?? (mapData === defaultRouteMap ? asset("route-map-photo") : null);
  const hasAnyPoints = Boolean(mapImage || markers.length > 0);

  return (
    <main className="phone-screen route-map-screen">
      <ScheduleDetailHeader dayIndex={dayIndex} date={date} destination={destination} onBack={onBack} />
      <div className="route-map-canvas">
        {!hasAnyPoints ? (
          <div className="route-map-empty">
            <p>이 일차에는 좌표가 포함된 장소가 아직 없습니다.</p>
          </div>
        ) : mapImage ? (
          <img className="route-map-image" src={mapImage} alt="일정 장소와 동행자 경로 지도" />
        ) : (
          <>
            <svg className="mock-map-background" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <rect width="100" height="100" fill="#f4f3ef" />
              <path d="M62 -5 C55 18 58 40 67 58 C75 75 69 91 63 105 L79 105 C85 83 88 69 80 53 C70 34 69 13 76 -5 Z" fill="#a9def0" />
              <g fill="#cceabf"><rect x="2" y="8" width="17" height="12" /><rect x="75" y="5" width="18" height="17" /><rect x="76" y="62" width="20" height="17" /><rect x="3" y="79" width="23" height="16" /></g>
              <g stroke="#fff" strokeWidth="1.4" fill="none" opacity=".95">
                <path d="M0 12 L58 12 M0 26 L60 27 M0 42 L62 43 M0 61 L64 61 M0 78 L70 78 M8 0 L5 100 M22 0 L19 100 M38 0 L35 100 M52 0 L49 100 M88 0 L91 100" />
                <path d="M0 34 L55 5 M0 69 L62 35 M20 100 L63 72 M74 95 L100 75" />
              </g>
              <g fill="none" stroke="#a064dd" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                {routes.map((route) => <polyline key={route.id} points={route.points} strokeDasharray={route.type === "dashed" ? "3 3" : undefined} />)}
              </g>
            </svg>
            {markers.map((marker, idx) => {
              const isMeetingPoint = Boolean(meetingPoint && marker.x === meetingPoint.x && marker.y === meetingPoint.y);
              return (
                <div className={isMeetingPoint ? "route-map-marker at-meeting-point" : "route-map-marker"} style={{ left: `${marker.x}%`, top: `${marker.y}%` }} key={`${marker.id ?? idx}-${idx}`}>
                  {!isMeetingPoint && <span />}
                  <b>{marker.label}</b>
                </div>
              );
            })}
            {meetingPoint && (
              <span className="route-meeting-point" style={{ left: `${meetingPoint.x}%`, top: `${meetingPoint.y}%` }} aria-label={meetingPoint.label} />
            )}
          </>
        )}
        <div className="route-map-controls" aria-hidden="true"><span>＋</span><span>−</span><span>↙</span></div>
      </div>
      <div className="route-map-legend" style={{ backgroundImage: `url("${asset("route-map-toolbar")}")` }}>
        {routes.map((route) => <p key={route.id}><i className={route.type} /><span>{route.label}</span></p>)}
        {meetingPoint && <p><i className="meeting" /><span>{meetingPoint.label}</span></p>}
      </div>
    </main>
  );
}

function PlaceDetailScreen({ place, dayIndex, date, destination, nextEvent, onBack, onMap }) {
  return (
    <main className="phone-screen place-detail-screen">
      <ScheduleDetailHeader dayIndex={dayIndex} date={date} destination={destination} onBack={onBack} />
      <h2>{place.title}</h2>
      <img className="place-detail-image" src={place.image ?? heritagePhoto} alt={`${place.title} 풍경`} />
      <div className="place-visit-info">
        <p>
          <img className="place-info-icon" src={asset("place-visit-time")} width="23" height="28" alt="" />
          <b>방문시간</b><strong>{place.time}</strong>
        </p>
        <p>
          <img className="place-info-icon" src={asset("place-companions")} width="30" height="23" alt="" />
          <b>함께하는 사람</b><strong>{place.companions ?? "나"}</strong>
        </p>
      </div>
      <p className="place-description">
        {place.recommendationReason || place.description || `${place.title}에서 여행자들의 취향에 맞춘 시간을 보내요.`}
      </p>
      {nextEvent && (
        <div className="place-next-event">
          <b>다음 일정</b>
          <time>{nextEvent.time}</time>
          <strong>{nextEvent.title}</strong>
        </div>
      )}
      <button className="wide-action place-map-button" type="button" onClick={onMap}>지도에서 보기</button>
    </main>
  );
}

const timeOptions = Array.from({ length: 96 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, "0");
  const minute = String((index % 4) * 15).padStart(2, "0");
  return `${hour}:${minute}`;
});

function PurpleTimeSelect({ value, onChange, label, min }) {
  return (
    <span className="purple-time-select">
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
        {timeOptions.map((time) => (
          <option value={time} disabled={Boolean(min && time <= min)} key={time}>{time}</option>
        ))}
      </select>
    </span>
  );
}

function AddScheduleScreen({ onBack, onAdd, onSearchPlaces }) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("13:00");
  const [scheduleType, setScheduleType] = useState("common");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const effectiveTitle = (selectedPlace?.title ?? query.trim());
  const hasValidTimeRange = startTime !== "" && endTime !== "" && endTime > startTime && effectiveTitle.length > 0;

  const handleSearchPlace = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setErrorMessage(null);

    if (!onSearchPlaces) {
      setSelectedPlace({ title: trimmed });
      return;
    }

    setIsSearching(true);
    try {
      const results = await onSearchPlaces(trimmed);
      setSearchResults(results ?? []);
      setHasSearched(true);
      if (results?.length === 1) {
        setSelectedPlace({
          placeId: results[0].place_id,
          title: results[0].name,
          address: results[0].address,
          category: results[0].category,
        });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "장소 검색에 실패했습니다.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (place) => {
    setSelectedPlace({
      placeId: place.place_id,
      title: place.name,
      address: place.address,
      category: place.category,
    });
    setQuery(place.name);
    setSearchResults([]);
  };

  const submitSchedule = async () => {
    if (!hasValidTimeRange || isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await onAdd({
        placeId: selectedPlace?.placeId ?? null,
        time: startTime,
        endTime,
        title: effectiveTitle,
        type: scheduleType ?? "common",
        companions: "나",
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "일정을 추가하지 못했습니다.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="phone-screen add-schedule-screen">
      <header className="add-schedule-header"><button type="button" onClick={onBack} aria-label="일정 편집으로 돌아가기">‹</button><h1>일정 추가</h1></header>
      <form className="place-search" onSubmit={(event) => { event.preventDefault(); handleSearchPlace(); }}>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (selectedPlace && event.target.value !== selectedPlace.title) {
              setSelectedPlace(null);
            }
          }}
          placeholder="장소 검색 또는 일정명 입력"
          aria-label="추가할 장소 검색"
        />
        <button type="submit" aria-label="장소 검색" disabled={isSearching}><span /></button>
      </form>
      {searchResults.length > 0 && (
        <ul className="place-search-results" aria-label="장소 검색 결과">
          {searchResults.map((place) => (
            <li key={place.place_id}>
              <button type="button" onClick={() => handleSelectResult(place)}>
                <strong>{place.name}</strong>
                {(place.category || place.address) && (
                  <small>{[place.category, place.address].filter(Boolean).join(" · ")}</small>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {hasSearched && searchResults.length === 0 && !selectedPlace && (
        <p className="place-search-empty">검색 결과가 없어도 입력한 이름 그대로 추가할 수 있어요.</p>
      )}
      <div className={selectedPlace ? "add-schedule-map-placeholder selected" : "add-schedule-map-placeholder"}>
        {selectedPlace ? (
          <div className="selected-place-card">
            <strong>{selectedPlace.title}</strong>
            {selectedPlace.address && <span>{selectedPlace.address}</span>}
          </div>
        ) : (
          <span>{query.trim() ? `"${query.trim()}" 직접 입력` : "지도"}</span>
        )}
      </div>
      {selectedPlace && <h2>{selectedPlace.title}</h2>}
      <div className="add-schedule-times">
        <label><span>시작 시간</span><PurpleTimeSelect value={startTime} onChange={setStartTime} label="시작 시간" /></label>
        <label><span>종료 시간</span><PurpleTimeSelect value={endTime} onChange={setEndTime} label="종료 시간" min={startTime} /></label>
      </div>
      <div className="add-schedule-types" aria-label="일정 유형">
        {[{ id: "common", label: "공통 일정" }, { id: "separate", label: "분리 일정" }, { id: "alternate", label: "번갈아 일정" }].map((type) => (
          <button type="button" className={scheduleType === type.id ? "active" : ""} onClick={() => setScheduleType(type.id)} key={type.id}>
            {type.label}
          </button>
        ))}
      </div>
      {errorMessage && <p className="api-error-banner" role="alert">{errorMessage}</p>}
      <button className="wide-action add-schedule-submit" type="button" onClick={submitSchedule} disabled={!hasValidTimeRange || isSubmitting}>
        {isSubmitting ? "추가 중..." : "일정 추가"}
      </button>
    </main>
  );
}

function ScheduleEditScreen({
  days,
  initialDayIndex,
  onDaysChange,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onSearchPlaces,
  onConfirm,
}) {
  const [activeDayIndex, setActiveDayIndex] = useState(initialDayIndex);
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [selectedEventIndex, setSelectedEventIndex] = useState(null);
  const [sheetMode, setSheetMode] = useState("menu");
  const [editDraft, setEditDraft] = useState({ title: "", time: "", endTime: "" });
  const [isMutating, setIsMutating] = useState(false);
  const [sheetError, setSheetError] = useState(null);

  const activeDay = days[activeDayIndex] ?? days[0];
  const hours = Array.from({ length: 15 }, (_, index) => index + 10);

  const addEvent = async (newEvent) => {
    if (onAddItem) {
      await onAddItem(activeDay, newEvent);
      setShowAddSchedule(false);
      return;
    }
    onDaysChange((current) => current.map((day, dayIndex) => dayIndex === activeDayIndex
      ? { ...day, schedule: [...day.schedule, newEvent].sort((first, second) => first.time.localeCompare(second.time)) }
      : day));
    setShowAddSchedule(false);
  };

  const openEventSheet = (eventIndex) => {
    const event = activeDay.schedule[eventIndex];
    setSelectedEventIndex(eventIndex);
    setEditDraft({ title: event.title, time: event.time, endTime: event.endTime ?? event.time });
    setSheetMode("menu");
    setSheetError(null);
  };

  const closeEventSheet = () => {
    if (isMutating) return;
    setSelectedEventIndex(null);
    setSheetMode("menu");
    setSheetError(null);
  };

  const saveEventChanges = async () => {
    const targetEvent = activeDay.schedule[selectedEventIndex];
    if (!targetEvent) return;
    const nextTitle = editDraft.title.trim() || "새 일정";
    const nextStart = editDraft.time || "10:00";
    const nextEnd = editDraft.endTime || nextStart;

    if (onUpdateItem && targetEvent.id) {
      setIsMutating(true);
      setSheetError(null);
      try {
        await onUpdateItem(targetEvent.id, {
          title: nextTitle,
          start_time: nextStart,
          end_time: nextEnd,
        });
        setSelectedEventIndex(null);
        setSheetMode("menu");
      } catch (error) {
        setSheetError(error instanceof Error ? error.message : "일정을 수정하지 못했습니다.");
      } finally {
        setIsMutating(false);
      }
      return;
    }

    onDaysChange((current) => current.map((day, dayIndex) => dayIndex === activeDayIndex
      ? {
          ...day,
          schedule: day.schedule.map((event, index) =>
            index === selectedEventIndex
              ? { ...event, title: nextTitle, time: nextStart, endTime: nextEnd }
              : event,
          ),
        }
      : day));
    setSelectedEventIndex(null);
    setSheetMode("menu");
  };

  const deleteEvent = async () => {
    const targetEvent = activeDay.schedule[selectedEventIndex];
    if (!targetEvent) return;

    if (onDeleteItem && targetEvent.id) {
      setIsMutating(true);
      setSheetError(null);
      try {
        await onDeleteItem(targetEvent.id);
        setSelectedEventIndex(null);
        setSheetMode("menu");
      } catch (error) {
        setSheetError(error instanceof Error ? error.message : "일정을 삭제하지 못했습니다.");
      } finally {
        setIsMutating(false);
      }
      return;
    }

    onDaysChange((current) => current.map((day, dayIndex) => dayIndex === activeDayIndex
      ? { ...day, schedule: day.schedule.filter((_, index) => index !== selectedEventIndex) }
      : day));
    setSelectedEventIndex(null);
    setSheetMode("menu");
  };

  const getEventStyle = (event) => {
    const [hour, minute] = (event.time || "10:00").split(":").map(Number);
    const start = hour + (minute || 0) / 60;
    const endParts = (event.endTime ?? "").split(":").map(Number);
    const end = Number.isFinite(endParts[0]) ? endParts[0] + (endParts[1] || 0) / 60 : start + 1;
    return { top: `${Math.max(0, start - 10) * 79}px`, height: `${Math.max(76, Math.min(236, (end - start) * 79))}px` };
  };

  const formatKoreanTime = (value) => {
    const [hourString, minute = "00"] = (value || "10:00").split(":");
    const hour = Number(hourString);
    const period = hour < 12 ? "오전" : "오후";
    const displayHour = hour % 12 || 12;
    return `${period} ${displayHour}:${minute}`;
  };

  const formatHour = (hour) => {
    if (hour === 12) return { period: "정오", value: "" };
    if (hour === 24) return { period: "오전", value: "12시" };
    return { period: hour < 12 ? "오전" : "오후", value: `${hour > 12 ? hour - 12 : hour}시` };
  };

  if (showAddSchedule) {
    return <AddScheduleScreen onBack={() => setShowAddSchedule(false)} onAdd={addEvent} onSearchPlaces={onSearchPlaces} />;
  }

  return (
    <main className="phone-screen schedule-edit-screen">
      <div className="schedule-edit-content">
        <header className="schedule-edit-header">
          <h1>일정 편집</h1>
          <button type="button" onClick={() => setShowAddSchedule(true)} aria-label="일정 추가">＋</button>
        </header>
        <div className="schedule-day-tabs" role="tablist" aria-label="편집할 날짜">
          {days.map((day, index) => <button type="button" role="tab" aria-selected={activeDayIndex === index} className={activeDayIndex === index ? "active" : ""} onClick={() => setActiveDayIndex(index)} key={day.id ?? index}>Day {index + 1}</button>)}
        </div>
        <div className="schedule-grid">
          <div className="schedule-hour-labels">
            {hours.map((hour) => {
              const label = formatHour(hour);
              return <div className="schedule-hour" key={hour}><small>{label.period}</small><strong>{label.value}</strong></div>;
            })}
          </div>
          <div className="schedule-grid-lines">{hours.map((hour) => <i key={hour} />)}</div>
          <div className="schedule-edit-events">
            {activeDay.schedule.map((event, index) => (
              <button className="schedule-edit-event" type="button" style={getEventStyle(event)} onClick={() => openEventSheet(index)} key={`${event.id ?? event.time}-${index}`}>
                <strong>{event.title}</strong>
                <small>{formatKoreanTime(event.time)} - {formatKoreanTime(event.endTime ?? event.time)}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="schedule-confirm-footer"><button className="schedule-confirm-button" type="button" onClick={onConfirm}>일정 확정</button></div>
      {selectedEventIndex !== null && (
        <div className="event-sheet-overlay" role="presentation" onClick={closeEventSheet}>
          <section className="event-action-sheet" role="dialog" aria-modal="true" aria-label="일정 수정 또는 삭제" onClick={(event) => event.stopPropagation()}>
            <i className="event-sheet-handle" />
            {sheetMode === "menu" ? (
              <>
                <h2>{activeDay.schedule[selectedEventIndex]?.title}</h2>
                <p>DAY {activeDayIndex + 1} · {activeDay.schedule[selectedEventIndex]?.time}</p>
                {sheetError && <p className="api-error-banner" role="alert">{sheetError}</p>}
                <button type="button" className="event-sheet-action edit" onClick={() => setSheetMode("edit")} disabled={isMutating}><span aria-hidden="true">✎</span>일정 수정</button>
                <button type="button" className="event-sheet-action delete" onClick={deleteEvent} disabled={isMutating}><span className="trash-icon" aria-hidden="true" />{isMutating ? "삭제 중..." : "일정 삭제"}</button>
              </>
            ) : (
              <>
                <h2>일정 수정</h2>
                <label className="event-sheet-field"><span>일정명</span><input value={editDraft.title} onChange={(event) => setEditDraft((current) => ({ ...current, title: event.target.value }))} /></label>
                <div className="event-sheet-time-row">
                  <label className="event-sheet-field"><span>시작 시간</span><PurpleTimeSelect value={editDraft.time} onChange={(time) => setEditDraft((current) => ({ ...current, time }))} label="수정할 시작 시간" /></label>
                  <label className="event-sheet-field"><span>종료 시간</span><PurpleTimeSelect value={editDraft.endTime} onChange={(endTime) => setEditDraft((current) => ({ ...current, endTime }))} label="수정할 종료 시간" min={editDraft.time} /></label>
                </div>
                {sheetError && <p className="api-error-banner" role="alert">{sheetError}</p>}
                <div className="event-sheet-edit-actions">
                  <button type="button" onClick={() => setSheetMode("menu")} disabled={isMutating}>취소</button>
                  <button type="button" onClick={saveEventChanges} disabled={isMutating}>{isMutating ? "저장 중..." : "저장"}</button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

function DayDetailScreen({
  days,
  dayIndex,
  startDate,
  destination = "도쿄",
  onBack,
  onDaysChange,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onSearchPlaces,
}) {
  const day = days[dayIndex];
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [showEditor, setShowEditor] = useState(false);

  if (showEditor) {
    return (
      <ScheduleEditScreen
        days={days}
        initialDayIndex={dayIndex}
        onDaysChange={onDaysChange}
        onAddItem={onAddItem}
        onUpdateItem={onUpdateItem}
        onDeleteItem={onDeleteItem}
        onSearchPlaces={onSearchPlaces}
        onConfirm={() => setShowEditor(false)}
      />
    );
  }

  const detailDate = startDate ? new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + dayIndex) : null;

  if (showMap) {
    return <RouteMapScreen dayIndex={dayIndex} date={detailDate} destination={destination} mapData={day.map ?? defaultRouteMap} onBack={() => setShowMap(false)} />;
  }

  if (selectedPlace) {
    return <PlaceDetailScreen place={selectedPlace.place} dayIndex={dayIndex} date={detailDate} destination={destination} nextEvent={selectedPlace.nextEvent} onBack={() => setSelectedPlace(null)} onMap={() => setShowMap(true)} />;
  }

  return (
    <main className="phone-screen day-detail-screen">
      <div className="day-detail-scroll">
        <header className="day-detail-header">
          <button type="button" className="day-back-button" onClick={onBack} aria-label="일정 목록으로 돌아가기"><img src={asset("day-detail-back")} width="11" height="21" alt="" /></button>
          <h1>Day {dayIndex + 1}</h1>
          <button type="button" className="day-edit-button" onClick={() => setShowEditor(true)} aria-label="일정 수정"><img src={asset("day-detail-edit")} width="34" height="34" alt="" /></button>
        </header>
        <div className="day-timeline" style={{ "--timeline-line-height": `${522 + Math.max(0, day.schedule.length - 5) * 78}px` }}>
          {day.schedule.map((event, eventIndex) => (
            <div className="timeline-event" key={`${event.id ?? event.time}-${eventIndex}`}>
              <time>{event.time}</time>
              <span className={event.type === "separate" ? "timeline-node filled" : "timeline-node"} />
              <div className="timeline-event-content">
                <strong title={event.title}>{event.title}</strong>
                {event.split?.map((item, splitIndex) => (
                  <div className="split-schedule" key={`${item.label}-${splitIndex}`}>
                    <small>{item.label}</small>
                    <span>{item.title}</span>
                    <button type="button" className="split-detail-button" onClick={() => setSelectedPlace({ place: { ...item, time: event.time, companions: item.label }, nextEvent: day.schedule[eventIndex + 1] })} aria-label={`${item.title} 상세 보기`}>›</button>
                  </div>
                ))}
              </div>
              {!event.split && <button type="button" className="timeline-chevron" onClick={() => setSelectedPlace({ place: event, nextEvent: day.schedule[eventIndex + 1] })} aria-label={`${event.title} 상세 보기`}>›</button>}
            </div>
          ))}
        </div>
      </div>
      <button className="wide-action day-map-button" type="button" onClick={() => setShowMap(true)}>지도에서 보기</button>
    </main>
  );
}

function ItineraryResultScreen({
  dates,
  participantCount,
  itinerary,
  onDaysChange,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onSearchPlaces,
  onStart,
  onRegenerate,
  isActivating,
  errorMessage,
}) {
  const [filter, setFilter] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const filters = [
    { id: "common", label: "공통 일정" },
    { id: "separate", label: "분리 일정" },
    { id: "alternate", label: "번갈아 일정" },
  ];

  const days = useMemo(() => itinerary?.days ?? [], [itinerary?.days]);
  const filteredDays = useMemo(() => {
    const entries = days.map((day, index) => ({ day, index }));
    if (!filter) return entries;
    return entries.filter(({ day }) => (day.schedule ?? []).some((item) => (item.type ?? "common") === filter));
  }, [days, filter]);

  const formatResultDates = () => {
    if (!dates?.start || !dates?.end) return "2026.11.3-11.5";
    return `${dates.start.getFullYear()}.${dates.start.getMonth() + 1}.${dates.start.getDate()}-${dates.end.getMonth() + 1}.${dates.end.getDate()}`;
  };

  if (selectedDay !== null) {
    return (
      <DayDetailScreen
        days={days}
        dayIndex={selectedDay}
        startDate={dates?.start}
        destination={itinerary?.destination ?? "일본"}
        onBack={() => setSelectedDay(null)}
        onDaysChange={onDaysChange}
        onAddItem={onAddItem}
        onUpdateItem={onUpdateItem}
        onDeleteItem={onDeleteItem}
        onSearchPlaces={onSearchPlaces}
      />
    );
  }

  return (
    <main className="phone-screen itinerary-result-screen">
      <h1>일정을 확인해보세요!</h1>
      <div className="result-summary">
        <div className="result-summary-region"><small>여행지역</small><strong>{itinerary?.destination ?? "일본"}</strong></div>
        <div className="result-summary-people"><small>동행 인원</small><strong>총 {participantCount}명</strong></div>
        <div className="result-summary-dates"><small>여행일정</small><strong>{formatResultDates()}</strong></div>
      </div>
      <div className="result-filters" role="tablist" aria-label="일정 유형">
        {filters.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={filter === item.id ? "active" : ""}
            onClick={() => setFilter(filter === item.id ? null : item.id)}
            key={item.id}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="result-day-list">
        {filteredDays.map(({ day, index: dayIndex }) => (
          <button className="result-day-card" type="button" onClick={() => setSelectedDay(dayIndex)} key={day.id ?? dayIndex}>
            <span className="result-day-heading"><b>DAY {dayIndex + 1}</b><strong>{day.title ?? "프로그램명"}</strong></span>
            <span className="result-image-row">
              {(day.images ?? [null, null, null]).slice(0, 3).map((imageUrl, imageIndex) => (
                <span className="result-image-slot" key={`${day.id ?? dayIndex}-${imageIndex}`}>
                  {imageUrl ? <img src={imageUrl} alt="" /> : null}
                </span>
              ))}
            </span>
            <span className="result-card-chevron" aria-hidden="true">›</span>
          </button>
        ))}
        {filteredDays.length === 0 && (
          <p className="trip-plan-empty">선택한 일정 유형이 포함된 날이 없습니다.</p>
        )}
      </div>
      {errorMessage && <p className="api-error-banner" role="alert">{errorMessage}</p>}
      <div className="result-footer-actions">
        {onRegenerate && (
          <button type="button" className="result-regenerate-button" onClick={onRegenerate} disabled={isActivating}>
            일정 다시 만들기
          </button>
        )}
        <button className="wide-action result-start-button" type="button" onClick={() => onStart(days)} disabled={isActivating || days.length === 0}>
          {isActivating ? "일정 확정 중..." : "여행 시작하기"}
        </button>
      </div>
    </main>
  );
}

function OnboardingApp({ initialScreen = "splash" }) {
  const [screen, setScreen] = useState(initialScreen);
  const [splashComplete, setSplashComplete] = useState(initialScreen !== "splash");
  const [authReady, setAuthReady] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [preferenceProfile, setPreferenceProfile] = useState(null);
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const [tripDetail, setTripDetail] = useState(null);
  const [sentInvitations, setSentInvitations] = useState([]);
  const [activeItinerary, setActiveItinerary] = useState(null);

  const [intro, setIntro] = useState(0);
  const [quizStep, setQuizStep] = useState(0);
  const [quizSelections, setQuizSelections] = useState({});
  const [quizReturnTarget, setQuizReturnTarget] = useState("survey");
  const [inviteReturnTarget, setInviteReturnTarget] = useState("waiting");

  const [tripDates, setTripDates] = useState(null);
  const [tripConditions, setTripConditions] = useState({
    companion: "친구",
    transport: "대중교통",
    budget: "50만원-100만원",
    tempo: "적당히",
  });

  const [activeJobStatus, setActiveJobStatus] = useState(null);
  const [generationDone, setGenerationDone] = useState(false);
  const [itineraryError, setItineraryError] = useState(null);
  const [screenError, setScreenError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loginHandledRef = useRef(false);
  const generationAbortRef = useRef(null);
  const generationStartRef = useRef(null);
  const [attemptedGenerationTrips, setAttemptedGenerationTrips] = useState(() => new Set());
  const markGenerationAttempt = useCallback((tripId) => {
    setAttemptedGenerationTrips(previous => previous.has(tripId) ? previous : new Set([...previous, tripId]));
  }, []);

  const displayName = getDisplayName(currentUser);
  const preferenceTags = useMemo(() => extractPreferenceTags(preferenceProfile), [preferenceProfile]);
  const preferenceTitle = useMemo(() => derivePreferenceTitle(preferenceTags), [preferenceTags]);

  const waitingParticipants = useMemo(() => {
    const members = (tripDetail?.members ?? []).map((member) => ({
      id: member.user_id,
      name: currentUser?.id && member.user_id === currentUser.id ? "나" : member.nickname,
      status: member.has_preference ? "complete" : "progress",
      avatar: member.profile_image_url,
    }));

    const pending = (sentInvitations ?? [])
      .filter((inv) => inv.status === "PENDING")
      .map((inv) => ({
        id: inv.invitation_id,
        name: inv.invitee_email || "초대된 동행자",
        status: "invite",
        avatar: null,
      }));

    if (members.length === 0 && currentUser) {
      return [{ id: currentUser.id, name: "나", status: preferenceProfile ? "complete" : "progress", avatar: currentUser.profile_image_url }, ...pending];
    }
    return [...members, ...pending];
  }, [tripDetail, sentInvitations, currentUser, preferenceProfile]);

  const effectiveDates = useMemo(() => {
    if (activeTrip?.start_date && activeTrip?.end_date) {
      const start = parseLocalDate(activeTrip.start_date);
      const end = parseLocalDate(activeTrip.end_date);
      if (start && end) return { start, end };
    }
    return tripDates;
  }, [activeTrip, tripDates]);

  const clearAbortController = () => {
    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
      generationAbortRef.current = null;
    }
  };

  useEffect(() => () => clearAbortController(), []);

  const syncItineraryFromDetail = useCallback((detail, trip, members, userId) => {
    const adapted = adaptItineraryDetail(detail, trip, members, userId);
    setActiveItinerary(adapted);
    return adapted;
  }, []);

  const resumeJobPolling = useCallback(
    async (trip, detail, jobId, userId) => {
      clearAbortController();
      const controller = new AbortController();
      generationAbortRef.current = controller;

      setItineraryError(null);
      setGenerationDone(false);
      setScreen("aiScheduleLoading");

      try {
        const itineraryDetail = await pollGenerationJobUntilComplete(trip.trip_id, jobId, {
          signal: controller.signal,
          onStatusChange: (status) => setActiveJobStatus(status),
        });
        syncItineraryFromDetail(itineraryDetail, trip, detail.members, userId);
        setGenerationDone(true);
      } catch (error) {
        if (error?.name === "AbortError") return;
        setItineraryError(error instanceof Error ? error.message : "일정을 생성하지 못했습니다.");
      }
    },
    [syncItineraryFromDetail],
  );

  const loadTripWorkspace = useCallback(
    async (tripId, userOverride = null) => {
      const targetUserId = userOverride?.id ?? currentUser?.id;
      const [detail, itineraries, sent, jobs] = await Promise.all([
        getTripDetail(tripId),
        getItineraries(tripId),
        getSentInvitations(tripId),
        getGenerationJobs(tripId),
      ]);

      setActiveTrip(detail);
      setTripDetail(detail);
      setSentInvitations(sent ?? []);

      if (isTripOwner(detail, targetUserId)) {
        try { setTripConditions(readTripConditions(window.localStorage, targetUserId, detail)); }
        catch { setTripConditions(readTripConditions(null, targetUserId, detail)); }
      }

      if ((jobs ?? []).length > 0) markGenerationAttempt(tripId);

      const activeMeta = (itineraries ?? []).find((item) => item.status === "ACTIVE");
      if (activeMeta) {
        const itineraryDetail = await getItineraryDetail(tripId, activeMeta.itinerary_id);
        syncItineraryFromDetail(itineraryDetail, detail, detail.members, targetUserId);
        setScreen("trip");
        return;
      }

      const draftMeta = (itineraries ?? []).find((item) => item.status === "DRAFT");
      if (draftMeta) {
        const itineraryDetail = await getItineraryDetail(tripId, draftMeta.itinerary_id);
        syncItineraryFromDetail(itineraryDetail, detail, detail.members, targetUserId);
        setScreen("itineraryResult");
        return;
      }

      const runningJob = (jobs ?? []).find(
        (job) => job.status === "PENDING" || job.status === "RUNNING",
      );
      if (runningJob) {
        setActiveJobStatus(runningJob);
        void resumeJobPolling(detail, detail, runningJob.job_id, targetUserId);
        return;
      }

      const failedJob = (jobs ?? [])[0];
      if (failedJob?.status === "FAILED") {
        setActiveJobStatus(failedJob);
        void resumeJobPolling(detail, detail, failedJob.job_id, targetUserId);
        return;
      }

      setActiveItinerary(null);
      setScreen("waiting");
    },
    [currentUser?.id, resumeJobPolling, syncItineraryFromDetail, markGenerationAttempt],
  );

  const bootstrapSession = useCallback(
    async (loginResult) => {
      const user = loginResult?.user ?? null;
      setCurrentUser(user);
      setScreenError(null);

      const [prefProfile, invitations, myTrips] = await Promise.all([
        getMyPreferenceProfile(),
        getMyInvitations(),
        getMyTrips(),
      ]);

      setPreferenceProfile(prefProfile);
      setPendingInvitations(invitations ?? []);
      setTrips(myTrips ?? []);

      const progress = preferenceProgress(prefProfile);
      setQuizSelections(progress.selections);
      if (!progress.complete) {
        setQuizStep(progress.firstMissingStep);
        setQuizReturnTarget((myTrips ?? []).length > 0 ? "workspace" : "survey");
        setScreen(loginResult?.is_new_user ? "welcome" : "quiz");
        return;
      }

      if ((invitations ?? []).length > 0) {
        setScreen("inviteReceived");
        return;
      }

      if ((myTrips ?? []).length > 0) {
        const preferredTrip =
          myTrips.find((item) => item.status === "CONFIRMED" || item.status === "PLANNING") ??
          myTrips[0];
        await loadTripWorkspace(preferredTrip.trip_id, user);
        return;
      }

      setScreen("detailIntro");
    },
    [loadTripWorkspace],
  );

  useEffect(() => {
    if (initialScreen !== "splash") return undefined;
    const transitionTimer = window.setTimeout(() => setScreen((current) => (current === "splash" ? "transition" : current)), SPLASH_DURATION);
    const loginTimer = window.setTimeout(() => {
      setSplashComplete(true);
      setScreen((current) => (current === "transition" || current === "splash" ? "login" : current));
    }, SPLASH_DURATION + TRANSITION_DURATION);
    return () => {
      window.clearTimeout(transitionTimer);
      window.clearTimeout(loginTimer);
    };
  }, [initialScreen]);

  useEffect(() => {
    const unsubscribe = subscribeAuthState(async (firebaseUser) => {
      if (!firebaseUser) {
        setAuthReady(true);
        return;
      }
      if (loginHandledRef.current) {
        setAuthReady(true);
        return;
      }
      try {
        const idToken = await firebaseUser.getIdToken();
        const loginResult = await loginWithGoogle(idToken);
        await bootstrapSession(loginResult);
      } catch (error) {
        setScreenError(error instanceof Error ? error.message : "로그인 세션 복원에 실패했습니다.");
        setScreen("login");
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [bootstrapSession]);

  const handleGoogleLogin = async () => {
    setScreenError(null);
    setIsSubmitting(true);
    loginHandledRef.current = true;
    try {
      const { idToken } = await signInWithGoogle();
      const loginResult = await loginWithGoogle(idToken);
      await bootstrapSession(loginResult);
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "Google 로그인에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
      loginHandledRef.current = false;
    }
  };

  const handleQuizNext = async () => {
    if (quizStep < quizQuestions.length - 1) {
      setQuizStep(quizStep + 1);
      return;
    }

    setScreenError(null);
    setIsSubmitting(true);
    try {
      const answers = buildPreferenceAnswers(quizSelections, quizQuestions);
      const progress = preferenceProgress({ profile_data: { answers } });
      if (!progress.complete) {
        setQuizStep(progress.firstMissingStep);
        throw new Error("모든 질문에서 마음에 드는 사진을 하나 이상 골라 주세요.");
      }
      const savedProfile = await saveMyPreferenceProfile(answers, "v1.0");
      setPreferenceProfile(savedProfile);

      if (quizReturnTarget === "trip" && activeTrip && activeItinerary) {
        setScreen("trip");
        return;
      }
      if (quizReturnTarget === "waiting" && activeTrip) {
        await loadTripWorkspace(activeTrip.trip_id);
        return;
      }
      if (pendingInvitations.length > 0) {
        setScreen("inviteReceived");
        return;
      }
      if (quizReturnTarget === "workspace" && trips.length > 0) {
        const preferredTrip = trips.find(item => item.status === "CONFIRMED" || item.status === "PLANNING") ?? trips[0];
        await loadTripWorkspace(preferredTrip.trip_id);
        return;
      }
      setScreen("detailIntro");
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "취향 저장에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProfilePhoto = async (photo) => {
    if (!currentUser?.id) throw new Error("로그인 상태를 확인한 뒤 다시 시도해 주세요.");
    const updatedUser = await updateMyProfile({
      nickname: getDisplayName(currentUser),
      profileImageUrl: photo,
    });
    setCurrentUser((current) => current?.id === updatedUser.id ? updatedUser : current);
    return updatedUser;
  };

  const handleCreateTrip = async () => {
    if (!tripDates?.start || !tripDates?.end) {
      setScreen("calendar");
      return;
    }

    setScreenError(null);
    setIsSubmitting(true);
    try {
      const created = await createTrip({
        title: "도쿄 여행",
        destination: "도쿄",
        startDate: formatLocalDate(tripDates.start),
        endDate: formatLocalDate(tripDates.end),
        budget: budgetLabelToAmount(tripConditions.budget),
        currency: "KRW",
      });

      try { saveTripConditions(window.localStorage, currentUser?.id, created.trip_id, tripConditions); }
      catch { setScreenError("여행 조건은 현재 화면에서 유지되지만 이 기기에 저장하지 못했어요."); }

      const [detail, myTrips] = await Promise.all([
        getTripDetail(created.trip_id),
        getMyTrips(),
      ]);
      setActiveTrip(detail);
      setTripDetail(detail);
      setSentInvitations([]);
      setTrips(myTrips ?? []);
      setInviteReturnTarget("waiting");
      setScreen("invite");
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "여행을 생성하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendInvitations = async (emails) => {
    if (!activeTrip?.trip_id) return;

    if (emails.length === 0) {
      setScreenError(null);
      setScreen(inviteReturnTarget === "trip" ? "trip" : "waiting");
      return;
    }

    setScreenError(null);
    setIsSubmitting(true);
    try {
      const results = await Promise.allSettled(
        emails.map((inviteeEmail) => createInvitation(activeTrip.trip_id, { inviteeEmail })),
      );
      const failed = results.filter((result) => result.status === "rejected");
      const sent = await getSentInvitations(activeTrip.trip_id);
      setSentInvitations(sent ?? []);

      if (failed.length === emails.length) {
        const firstReason = failed[0]?.reason;
        setScreenError(firstReason instanceof Error ? firstReason.message : "초대 발송에 실패했습니다.");
        return;
      }

      if (failed.length > 0) {
        const firstReason = failed[0]?.reason;
        setScreenError(
          `일부 초대가 실패했습니다: ${firstReason instanceof Error ? firstReason.message : "오류"}`,
        );
      }
      setScreen(inviteReturnTarget === "trip" ? "trip" : "waiting");
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "초대 발송 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcceptInvitation = async () => {
    const invitation = pendingInvitations[0];
    if (!invitation) return;

    setScreenError(null);
    setIsSubmitting(true);
    try {
      await acceptInvitation(invitation.invitation_id);
      const remaining = pendingInvitations.slice(1);
      setPendingInvitations(remaining);
      const myTrips = await getMyTrips();
      setTrips(myTrips ?? []);
      await loadTripWorkspace(invitation.trip_id);
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "초대를 수락하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectInvitation = async () => {
    const invitation = pendingInvitations[0];
    if (!invitation) return;

    setScreenError(null);
    setIsSubmitting(true);
    try {
      await rejectInvitation(invitation.invitation_id);
      const remaining = pendingInvitations.slice(1);
      setPendingInvitations(remaining);
      if (remaining.length > 0) {
        return;
      }
      if (trips.length > 0) {
        const nextTrip = trips[0];
        await loadTripWorkspace(nextTrip.trip_id);
      } else {
        setScreen("detailIntro");
      }
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "초대를 거절하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startAiGeneration = useCallback(async ({ automatic = false } = {}) => {
    if (!activeTrip?.trip_id) return;
    if (generationStartRef.current && !generationStartRef.current.signal.aborted) return;

    clearAbortController();
    const controller = new AbortController();
    generationAbortRef.current = controller;
    generationStartRef.current = controller;
    markGenerationAttempt(activeTrip.trip_id);

    setItineraryError(null);
    setGenerationDone(false);
    setActiveJobStatus({ status: "PENDING", progress_percent: 0 });
    setScreen("aiScheduleLoading");

    try {
      const detail = await startAndPollItineraryGeneration(
        activeTrip.trip_id,
        {
          destination: "일본",
          include_budget_optimization: true,
          conditions: {
            companion: tripConditions.companion,
            transport: tripConditions.transport,
            budget: tripConditions.budget,
            tempo: tripConditions.tempo,
          },
        },
        {
          userId: currentUser?.id,
          automatic,
          signal: controller.signal,
          onStatusChange: (status) => setActiveJobStatus(status),
        },
      );
      syncItineraryFromDetail(detail, activeTrip, tripDetail?.members ?? [], currentUser?.id);
      setGenerationDone(true);
    } catch (error) {
      if (error?.name === "AbortError") return;
      if (error?.code === "PREFERENCE_REQUIRED") {
        setQuizSelections(error.details?.selections ?? {});
        setQuizStep(error.details?.firstMissingStep ?? 0);
        setQuizReturnTarget("waiting");
        setScreenError(error.message);
        setScreen("quiz");
        return;
      }
      setItineraryError(error instanceof Error ? error.message : "일정을 생성하지 못했습니다.");
    } finally {
      if (generationStartRef.current === controller) generationStartRef.current = null;
    }
  }, [activeTrip, tripConditions, tripDetail?.members, currentUser?.id, syncItineraryFromDetail, markGenerationAttempt]);
  const startAutomaticGeneration = useCallback(() => startAiGeneration({ automatic: true }), [startAiGeneration]);

  // CompanionWaitingScreen 폴링
  useEffect(() => {
    if (screen !== "waiting" || !activeTrip?.trip_id) return undefined;

    let cancelled = false;
    const pollWaitingState = async () => {
      try {
        const [detail, sent, jobs, itineraries] = await Promise.all([
          getTripDetail(activeTrip.trip_id),
          getSentInvitations(activeTrip.trip_id),
          getGenerationJobs(activeTrip.trip_id),
          getItineraries(activeTrip.trip_id),
        ]);
        if (cancelled) return;

        setActiveTrip(detail);
        setTripDetail(detail);
        setSentInvitations(sent ?? []);
        if ((jobs ?? []).length > 0) markGenerationAttempt(activeTrip.trip_id);

        const activeMeta = (itineraries ?? []).find((item) => item.status === "ACTIVE");
        if (activeMeta) {
          const itineraryDetail = await getItineraryDetail(activeTrip.trip_id, activeMeta.itinerary_id);
          if (!cancelled) {
            syncItineraryFromDetail(itineraryDetail, detail, detail.members, currentUser?.id);
            setScreen("trip");
          }
          return;
        }

        const draftMeta = (itineraries ?? []).find((item) => item.status === "DRAFT");
        if (draftMeta) {
          const itineraryDetail = await getItineraryDetail(activeTrip.trip_id, draftMeta.itinerary_id);
          if (!cancelled) {
            syncItineraryFromDetail(itineraryDetail, detail, detail.members, currentUser?.id);
            setScreen("itineraryResult");
          }
          return;
        }

        const runningJob = (jobs ?? []).find(
          (job) => job.status === "PENDING" || job.status === "RUNNING",
        );
        if (runningJob) {
          setActiveJobStatus(runningJob);
          void resumeJobPolling(detail, detail, runningJob.job_id, currentUser?.id);
        }
      } catch {
        // 일시적 네트워크 오류는 다음 폴링 주기에 재시도
      }
    };

    const timer = window.setInterval(pollWaitingState, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [screen, activeTrip?.trip_id, currentUser?.id, resumeJobPolling, syncItineraryFromDetail, markGenerationAttempt]);

  const reloadActiveItinerary = useCallback(async () => {
    const itineraryId = activeItinerary?.itineraryId;
    if (!activeTrip?.trip_id || !itineraryId) return;
    const detail = await getItineraryDetail(activeTrip.trip_id, itineraryId);
    syncItineraryFromDetail(detail, activeTrip, tripDetail?.members ?? [], currentUser?.id);
  }, [activeTrip, activeItinerary, tripDetail?.members, currentUser?.id, syncItineraryFromDetail]);

  const handleAddItineraryItem = async (day, newEvent) => {
    if (!activeTrip?.trip_id || !activeItinerary?.itineraryId || !day?.id) return;
    await addItineraryItem(activeTrip.trip_id, activeItinerary.itineraryId, day.id, {
      place_id: newEvent.placeId ?? null,
      title: newEvent.title,
      start_time: newEvent.time,
      end_time: newEvent.endTime,
      display_order: (day.schedule?.length ?? 0) + 1,
      mode: newEvent.type ?? "common",
    });
    await reloadActiveItinerary();
  };

  const handleUpdateItineraryItem = async (itemId, payload) => {
    if (!activeTrip?.trip_id) return;
    await updateItineraryItem(activeTrip.trip_id, itemId, payload);
    await reloadActiveItinerary();
  };

  const handleDeleteItineraryItem = async (itemId) => {
    if (!activeTrip?.trip_id) return;
    await deleteItineraryItem(activeTrip.trip_id, itemId);
    await reloadActiveItinerary();
  };

  const handleActivateItinerary = async () => {
    if (!activeTrip?.trip_id || !activeItinerary?.itineraryId) return;
    setScreenError(null);
    setIsSubmitting(true);
    try {
      await activateItinerary(activeTrip.trip_id, activeItinerary.itineraryId);
      await reloadActiveItinerary();
      const myTrips = await getMyTrips();
      setTrips(myTrips ?? []);
      setScreen("trip");
    } catch (error) {
      setScreenError(error instanceof Error ? error.message : "일정을 확정하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    clearAbortController();
    await signOutFirebase();
    setCurrentUser(null);
    setPreferenceProfile(null);
    setPendingInvitations([]);
    setTrips([]);
    setActiveTrip(null);
    setTripDetail(null);
    setSentInvitations([]);
    setActiveItinerary(null);
    setQuizSelections({});
    setQuizStep(0);
    setScreenError(null);
    setScreen("login");
  };

  if (screen === "splash") return <ScreenFrame><SplashScreen /></ScreenFrame>;
  if (screen === "transition") return <ScreenFrame><LogoTransitionScreen /></ScreenFrame>;
  if (screen === "login") {
    const firebaseWarning = !isFirebaseConfigured
      ? ".env 파일에 Firebase 웹 설정(VITE_FIREBASE_API_KEY 등)을 입력해 주세요."
      : null;
    return (
      <ScreenFrame>
        <LoginScreen
          onContinue={handleGoogleLogin}
          isLoading={isSubmitting || (!authReady && !splashComplete)}
          errorMessage={screenError || firebaseWarning}
        />
      </ScreenFrame>
    );
  }
  if (screen === "welcome") return <ScreenFrame><WelcomeScreen displayName={displayName} onNext={() => setScreen("intro")} /></ScreenFrame>;
  if (screen === "intro") return <ScreenFrame><IntroScreen key={`intro-${intro}`} index={intro} onNext={() => intro < 2 ? setIntro(intro + 1) : setScreen("quiz")} /></ScreenFrame>;
  if (screen === "loading") return <ScreenFrame><LoadingScreen /></ScreenFrame>;
  if (screen === "quiz") {
    const handleBackFromQuiz = () => {
      if (quizStep > 0) {
        setQuizStep((current) => Math.max(0, current - 1));
        return;
      }
      if (quizReturnTarget === "trip" && activeTrip && activeItinerary) {
        setScreen("trip");
      } else {
        void handleLogout();
      }
    };

    return (
      <ScreenFrame>
        <QuizScreen
          key={`quiz-${quizStep}`}
          step={quizStep}
          selected={quizSelections[quizStep]}
          onSelect={(value) => {
            setScreenError(null);
            setQuizSelections((current) => {
              const selectedOptions = current[quizStep] ?? [];
              return {
                ...current,
                [quizStep]: selectedOptions.includes(value)
                  ? selectedOptions.filter((option) => option !== value)
                  : [...selectedOptions, value],
              };
            });
          }}
          onBackAction={handleBackFromQuiz}
          backLabel={quizStep === 0 ? (quizReturnTarget === "trip" ? "돌아가기" : "로그아웃") : "이전으로"}
          onNext={handleQuizNext}
          isSaving={isSubmitting}
          errorMessage={screenError}
        />
      </ScreenFrame>
    );
  }
  if (screen === "detailIntro") return <ScreenFrame><DetailIntroScreen onNext={() => setScreen("calendar")} /></ScreenFrame>;
  if (screen === "calendar") return <ScreenFrame><CalendarScreen onNext={(start, end) => { setTripDates({ start, end }); setScreen("calendarConfirm"); }} /></ScreenFrame>;
  if (screen === "calendarConfirm") return <ScreenFrame><CalendarConfirmScreen dates={tripDates} onEdit={() => setScreen("calendar")} onNext={() => setScreen("companion")} /></ScreenFrame>;
  if (screen === "companion") {
    return (
      <ScreenFrame>
        <ChoiceScreen
          type="companion"
          initialValue={tripConditions.companion}
          onNext={(companion) => {
            setTripConditions((prev) => ({ ...prev, companion }));
            setScreen("transport");
          }}
        />
      </ScreenFrame>
    );
  }
  if (screen === "transport") {
    return (
      <ScreenFrame>
        <ChoiceScreen
          type="transport"
          initialValue={tripConditions.transport}
          onNext={(transport) => {
            setTripConditions((prev) => ({ ...prev, transport }));
            setScreen("budget");
          }}
        />
      </ScreenFrame>
    );
  }
  if (screen === "budget") {
    return (
      <ScreenFrame>
        <BudgetScreen
          initialValue={tripConditions.budget}
          onNext={(budget) => {
            setTripConditions((prev) => ({ ...prev, budget }));
            setScreen("tempo");
          }}
        />
      </ScreenFrame>
    );
  }
  if (screen === "tempo") {
    return (
      <ScreenFrame>
        <TempoScreen
          initialValue={tripConditions.tempo}
          onNext={(tempo) => {
            setTripConditions((prev) => ({ ...prev, tempo }));
            setScreen("complete");
          }}
        />
      </ScreenFrame>
    );
  }
  if (screen === "complete") {
    return (
      <ScreenFrame>
        <CompleteScreen
          displayName={displayName}
          onRetry={() => {
            setQuizStep(0);
            setQuizReturnTarget("survey");
            setScreen("quiz");
          }}
          onCreate={handleCreateTrip}
          isCreating={isSubmitting}
          errorMessage={screenError}
        />
      </ScreenFrame>
    );
  }
  if (screen === "invite") {
    return (
      <ScreenFrame>
        <InviteScreen
          onSend={handleSendInvitations}
          onBack={inviteReturnTarget === "trip" ? () => setScreen("trip") : inviteReturnTarget === "waiting" ? () => setScreen("waiting") : null}
          isSending={isSubmitting}
          errorMessage={screenError}
        />
      </ScreenFrame>
    );
  }
  if (screen === "inviteReceived") {
    return (
      <ScreenFrame>
        <InviteSentScreen
          invitation={pendingInvitations[0]}
          displayName={displayName}
          dates={effectiveDates}
          onDecline={handleRejectInvitation}
          onAccept={handleAcceptInvitation}
          isProcessing={isSubmitting}
          errorMessage={screenError}
        />
      </ScreenFrame>
    );
  }
  if (screen === "waiting") {
    const readiness = generationReadiness({ trip: tripDetail, profile: preferenceProfile, invitations: sentInvitations, userId: currentUser?.id });
    return (
      <ScreenFrame>
        <CompanionWaitingScreen
          participants={waitingParticipants}
          onAllComplete={startAutomaticGeneration}
          canGenerateNow={readiness.ready && readiness.isOwner}
          autoStart={!attemptedGenerationTrips.has(activeTrip?.trip_id)}
          waitingForHost={readiness.ready && !readiness.isOwner}
          errorMessage={screenError}
          onGenerateNow={startAiGeneration}
          onAddInvite={() => {
            setInviteReturnTarget("waiting");
            setScreen("invite");
          }}
        />
      </ScreenFrame>
    );
  }
  if (screen === "aiScheduleLoading") {
    return (
      <ScreenFrame>
        <AiScheduleLoadingScreen
          jobStatus={activeJobStatus}
          isCompleted={generationDone}
          errorMessage={itineraryError}
          onRetry={startAiGeneration}
          onBack={() => {
            setItineraryError(null);
            setScreen("waiting");
          }}
          onComplete={() => {
            if (activeItinerary) setScreen("itineraryResult");
          }}
        />
      </ScreenFrame>
    );
  }
  if (screen === "itineraryResult") {
    return (
      <ScreenFrame>
        <ItineraryResultScreen
          dates={effectiveDates}
          participantCount={Math.max(1, tripDetail?.members?.length ?? 1)}
          itinerary={activeItinerary}
          onDaysChange={(updater) => {
            setActiveItinerary((current) => {
              if (!current) return current;
              const nextDays = typeof updater === "function" ? updater(current.days) : updater;
              return { ...current, days: nextDays };
            });
          }}
          onAddItem={handleAddItineraryItem}
          onUpdateItem={handleUpdateItineraryItem}
          onDeleteItem={handleDeleteItineraryItem}
          onSearchPlaces={searchPlaces}
          onStart={handleActivateItinerary}
          onRegenerate={isTripOwner(tripDetail, currentUser?.id) ? startAiGeneration : undefined}
          isActivating={isSubmitting}
          errorMessage={screenError}
        />
      </ScreenFrame>
    );
  }
  if (screen === "trip") {
    return <MainApp
      key={activeTrip?.trip_id ?? "no-trip"}
      source="remote"
      serverTrip={activeTrip}
      itinerary={activeItinerary?.sourceDetail ?? activeItinerary}
      participants={tripDetail?.members ?? []}
      user={currentUser}
      dates={effectiveDates}
      travelDetails={tripConditions}
      profileName={displayName}
      profilePhoto={currentUser?.profile_image_url}
      onUpdateProfilePhoto={handleUpdateProfilePhoto}
      preferenceTitle={preferenceTitle}
      preferenceTags={preferenceTags}
      serverTrips={trips}
      pendingInvitationsCount={pendingInvitations.length}
      onOpenInvitations={() => setScreen("inviteReceived")}
      onCreateTrip={() => { clearAbortController(); setActiveTrip(null); setTripDetail(null); setActiveItinerary(null); setTripDates(null); setScreen("detailIntro"); }}
      onSelectTrip={loadTripWorkspace}
      onLogout={handleLogout}
      onRetake={() => { setQuizStep(0); setQuizReturnTarget("trip"); setScreen("quiz"); }}
      onInvite={() => { setInviteReturnTarget("trip"); setScreen("invite"); }}
    />;
  }
  return <ScreenFrame><LoadingScreen message="화면을 불러오고 있어요" /></ScreenFrame>;
}

function DemoPreferenceQuiz({ profile, onBack, onComplete }) {
  const [step,setStep]=useState(0);
  const [selections,setSelections]=useState(profile.quizSelections ?? {});
  const finish=()=>{
    const tags=[...new Set(Object.entries(selections).flatMap(([index,selected])=>selected.map(option=>quizQuestions[Number(index)][1][option])))].slice(0,3);
    onComplete({quizSelections:selections,tags,preferenceTitle:tags.length ? tags.slice(0,2).join(" · ")+" 취향의 여행자":"나만의 여행 스타일을 찾는 여행자"});
  };
  return <ScreenFrame><QuizScreen step={step} selected={selections[step]} onSelect={option=>setSelections(current=>({...current,[step]:(current[step] ?? []).includes(option) ? current[step].filter(x=>x!==option):[...(current[step] ?? []),option]}))} onBackAction={step>0 ? ()=>setStep(current=>current-1):onBack} backLabel={step>0 ? "이전 질문":"마이페이지로"} onNext={()=>step<8 ? setStep(step+1):finish()} /></ScreenFrame>;
}

export default function App(props) {
  const screen=new URLSearchParams(window.location.search).get("screen");
  if(screen==="trip" || (!isFirebaseConfigured && !screen)) return <MainApp renderRetake={handlers=><DemoPreferenceQuiz {...handlers}/>} />;
  return <OnboardingApp {...props} initialScreen={screen==="login" ? "login":"splash"}/>;
}
