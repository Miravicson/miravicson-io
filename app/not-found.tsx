import HomeLayout from "./(home)/layout";
import Error404 from "./(home)/not-found";

// Unmatched URLs render here (outside the (home) group), so reuse its chrome
// and 404 UI to keep the page identical to `notFound()` inside (home).
export default function NotFound() {
  return (
    <HomeLayout>
      <Error404 />
    </HomeLayout>
  );
}
