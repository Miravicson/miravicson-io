import { RefreshCw } from "lucide-react";

const Loader: React.FC<{ text?: string }> = ({ text }) => {
  return (
    <div className="flex flex-col items-center w-full py-5">
      <RefreshCw className={`animate-spin h-12 w-12 text-primary-text`} />
      <p className="py-4 text-2xl font-medium">{text}</p>
    </div>
  );
};

export default Loader;
