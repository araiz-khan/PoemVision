import PoemGenerator from '@/components/poem-generator';

export default function Home() {
  return (
    <main className="py-12 px-4">
      <div className="mx-auto max-w-3xl w-full">
        <PoemGenerator />
      </div>
    </main>
  );
}
