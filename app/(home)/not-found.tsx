import Button from "@/components/button";
import Header from "@/components/header";

function Error404() {
  // Sized so the message and the button stay above the fold. The shared
  // SubDuedHeader scales to text-9xl, which pushes the button off-screen.
  return (
    <div>
      <Header className="mb-[1.5rem] sm:mb-[2rem] md:mb-[3rem]">
        <h1 className={`font-bold leading-[1] text-[1em] m-0`}>404</h1>
      </Header>
      <p className="mb-8 max-w-3xl text-2xl font-bold leading-tight md:text-4xl text-paragraph-text-color dark:text-d-paragraph-text-color">
        This is not the web page you are looking for.
      </p>
      <Button as="link" link="/">
        Go home
      </Button>
    </div>
  );
}

export default Error404;
