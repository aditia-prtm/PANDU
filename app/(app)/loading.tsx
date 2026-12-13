import { LoadingScreen } from "@/components/loading-screen";

export default function AppLoading() {
  return (
    <LoadingScreen
      variant="inline"
      label="Menyiapkan dasbor..."
      description="Mengambil data beasiswa dan berkas terbarumu."
    />
  );
}
