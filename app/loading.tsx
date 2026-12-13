import { LoadingScreen } from "@/components/loading-screen";

export default function RootLoading() {
  return (
    <LoadingScreen
      variant="full"
      label="Memuat Pandu..."
      description="Menyiapkan halaman untukmu."
    />
  );
}
