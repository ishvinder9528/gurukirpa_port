
export default async function handler() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;

  if (!token) {
    return Response.json(
      { error: "Instagram access token is not configured" },
      { status: 500 }
    );
  }

  const url = new URL("https://graph.instagram.com/v26.0/me/media");

  url.searchParams.set(
    "fields",
    "id,caption,media_type,media_url,thumbnail_url,permalink"
  );
  url.searchParams.set("limit", "5");
  url.searchParams.set("access_token", token);

  try {
    const response = await fetch(url);
    const data = await response.json();

    return Response.json(data, {
      status: response.ok ? 200 : response.status,
    });
  } catch {
    return Response.json(
      { error: "Unable to connect to Instagram API" },
      { status: 502 }
    );
  }
}

export const config = {
  path: "/api/instagram",
};
