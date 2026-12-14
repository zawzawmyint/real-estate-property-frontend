import { relay } from "@/features/documents/relay";
async function handle(
  request: Request,
  { params }: { params: Promise<{ id: string; path: string[] }> },
) {
  const { id, path } = await params;
  return relay(request, path, id);
}
export { handle as POST, handle as GET };
