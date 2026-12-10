// / 학생 화면 (서버 컴포넌트). 실제 동작은 브라우저용 StudentApp이 맡는다.
import StudentApp from "./_components/StudentApp";

export default function Home() {
  return (
    <main className="flex-1 bg-sky-50 px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="mb-6 text-center text-2xl font-extrabold text-sky-800 sm:text-3xl">오늘의 목표 한 줄</h1>
        <StudentApp />
      </div>
    </main>
  );
}
