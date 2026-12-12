import { useEffect, useState } from "react";

interface ChatAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  imageClassName?: string;
  fallbackClassName?: string;
  alt?: string;
}

const ChatAvatar = ({
  src,
  name,
  className = "",
  imageClassName = "h-full w-full object-cover",
  fallbackClassName = "",
  alt = "",
}: ChatAvatarProps) => {
  const [failed, setFailed] = useState(false);
  const hasSource = typeof src === "string" && src.trim().length > 0;

  useEffect(() => setFailed(false), [src]);

  const initials = name?.trim().slice(0, 1).toLocaleUpperCase() || "?";

  return (
    <div className={`flex items-center justify-center overflow-hidden ${className}`}>
      {hasSource && !failed ? (
        <img
          src={src!}
          alt={alt}
          className={imageClassName}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true" className={fallbackClassName}>{initials}</span>
      )}
    </div>
  );
};

export default ChatAvatar;
