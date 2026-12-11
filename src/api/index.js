// import axios from "axios";
import fetchJsonp from "fetch-jsonp";

/**
 * 音乐播放器
 */

// 获取音乐播放列表
export const getPlayerList = async (server, type, id) => {
  const res = await fetch(
    `${import.meta.env.VITE_SONG_API}?server=${server}&type=${type}&id=${id}`,
  );
  const data = await res.json();

  if (data[0].url.startsWith("@")) {
    // eslint-disable-next-line no-unused-vars
    const [handle, jsonpCallback, jsonpCallbackFunction, url] = data[0].url.split("@").slice(1);
    const jsonpData = await fetchJsonp(url).then((res) => res.json());
    const domain = (
      jsonpData.req_0.data.sip.find((i) => !i.startsWith("http://ws")) ||
      jsonpData.req_0.data.sip[0]
    ).replace("http://", "https://");

    return data.map((v, i) => ({
      name: v.name || v.title,
      artist: v.artist || v.author,
      url: domain + jsonpData.req_0.data.midurlinfo[i].purl,
      cover: v.cover || v.pic,
      lrc: v.lrc,
    }));
  } else {
    return data.map((v) => ({
      name: v.name || v.title,
      artist: v.artist || v.author,
      url: v.url,
      cover: v.cover || v.pic,
      lrc: v.lrc,
    }));
  }
};

/**
 * 一言
 */

// 获取一言数据
export const getHitokoto = async () => {
  const res = await fetch("https://v1.hitokoto.cn");
  return await res.json();
};

/**
 * 天气
 */

// 获取高德地理位置信息
export const getAdcode = async (key) => {
  const res = await fetch(`https://restapi.amap.com/v3/ip?key=${key}`);
  return await res.json();
};

// 获取高德地理天气信息
export const getWeather = async (key, city) => {
  const res = await fetch(
    `https://restapi.amap.com/v3/weather/weatherInfo?key=${key}&city=${city}`,
  );
  return await res.json();
};

// 备用天气 API：Open-Meteo（免费免 Key）+ IP 定位
// 返回结构与原教书先生 API 保持一致，供 Weather.vue 直接使用
export const getOtherWeather = async () => {
  // IP 定位：两个免费源互为备份，避免单源限流导致失败
  let lat = null;
  let lon = null;
  let city = "未知地区";
  try {
    const loc = await (await fetch("https://ipapi.co/json/")).json();
    if (loc && loc.latitude) {
      lat = loc.latitude;
      lon = loc.longitude;
      city = loc.city || city;
    }
  } catch (e) {}
  if (lat === null) {
    const loc2 = await (await fetch("https://ipwho.is/")).json();
    lat = loc2.latitude;
    lon = loc2.longitude;
    city = loc2.city || city;
  }
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m` +
    `&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
  const data = await (await fetch(url)).json();
  const codeMap = {
    0: "晴", 1: "晴间多云", 2: "多云", 3: "阴", 45: "雾", 48: "雾",
    51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 56: "冻雨", 57: "冻雨",
    61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨",
    71: "小雪", 73: "中雪", 75: "大雪", 77: "雪", 80: "阵雨",
    81: "阵雨", 82: "暴雨", 85: "阵雪", 86: "阵雪", 95: "雷阵雨",
    96: "雷阵雨", 99: "雷阵雨",
  };
  const dirs = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
  const windDir = dirs[Math.round((data.current.wind_direction_10m % 360) / 45) % 8];
  const kmh = data.current.wind_speed_10m;
  const beaufort = kmh < 1 ? 0 : kmh < 6 ? 1 : kmh < 12 ? 2 : kmh < 20 ? 3 : kmh < 29 ? 4 : kmh < 39 ? 5 : kmh < 50 ? 6 : kmh < 62 ? 7 : kmh < 75 ? 8 : kmh < 89 ? 9 : kmh < 103 ? 10 : kmh < 118 ? 11 : 12;
  return {
    result: {
      city: { City: city },
      condition: {
        day_weather: codeMap[data.current.weather_code] || "多云",
        min_degree: data.daily.temperature_2m_min[0],
        max_degree: data.daily.temperature_2m_max[0],
        day_wind_direction: windDir,
        day_wind_power: beaufort,
      },
    },
  };
};
