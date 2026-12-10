"use client";
// "곧 처음 화면으로 돌아가요" 안내 상자 (첫 화면·목표 화면이 같이 쓴다)

export default function IdleWarning({ secondsLeft }: { secondsLeft: number | null }) {
  if (secondsLeft === null) return null;
  return (
    <div
      role="status"
      className="sticky top-2 z-10 rounded-xl border-2 border-sky-600 bg-sky-100 px-4 py-3 text-center text-lg font-bold text-sky-900 shadow-md"
    >
      곧 처음 화면으로 돌아가요 ({secondsLeft}초)
      <span className="mt-1 block text-base font-medium">계속하려면 화면을 눌러 주세요.</span>
    </div>
  );
}
