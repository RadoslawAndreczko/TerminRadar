export function AuthHeading({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {description ? (
        <p className="text-muted-foreground mt-2 leading-relaxed">{description}</p>
      ) : null}
    </div>
  );
}
