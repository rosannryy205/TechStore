export default function HomeSkeleton() {
  return (
    <>
      <span role="status" className="sr-only">Đang tải sản phẩm</span>
      {[1, 2, 3, 4, 5].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex flex-wrap items-center gap-4 rounded-[18px] bg-white p-4 motion-safe:animate-pulse min-[641px]:flex-col min-[641px]:items-stretch min-[641px]:p-5"
        >
          <div className="aspect-square w-1/3 rounded-lg bg-[#f5f5f7] min-[641px]:w-full" />
          <div className="grow">
            <div className="h-5 rounded bg-[#f5f5f7]" />
            <div className="mt-3 h-5 w-2/3 rounded bg-[#f5f5f7]" />
          </div>
          <div className="flex w-full gap-2">
            <div className="h-11 flex-1 rounded-full bg-[#f5f5f7]" />
            <div className="h-11 flex-1 rounded-full bg-[#f5f5f7]" />
          </div>
        </div>
      ))}
    </>
  );
}
