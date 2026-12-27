/* 얼굴 촬영·특징 추출
 * - 카메라(getUserMedia) 또는 사진 파일 선택(휴대폰에서는 앨범 또는 카메라를 고를 수 있음)
 * - MediaPipe FaceLandmarker(브라우저 안에서 실행)로 얼굴 랜드마크를 구해 비율만 계산
 * - 사진은 서버로 전송하지 않습니다. 모델 파일만 CDN에서 내려받습니다.
 * - 랜드마크 모델을 불러오지 못하면 호출한 쪽에서 "직접 선택" 방식으로 전환합니다.
 * 이 모듈이 얻는 것은 눈·코·입의 상대 비율뿐이며, 건강·감정·질병 판단에는 사용하지 않습니다.
 */
(function (root) {
  'use strict';

  const MP_VERSION = '0.10.14';
  const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
  const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

  let stream = null;
  let landmarkerPromise = null;

  async function startCamera(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('이 브라우저에서는 카메라를 바로 쓸 수 없습니다. 아래 “사진 선택”을 이용해 주세요.');
    }
    stopCamera();
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
  }

  function stopCamera(video) {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    if (video) video.srcObject = null;
  }

  function loadLandmarker() {
    if (landmarkerPromise) return landmarkerPromise;
    landmarkerPromise = (async () => {
      const vision = await import(`${MP_BASE}/vision_bundle.mjs`);
      const fileset = await vision.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
      return vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MP_MODEL },
        runningMode: 'IMAGE',
        numFaces: 1,
      });
    })().catch((e) => {
      landmarkerPromise = null;
      throw e;
    });
    return landmarkerPromise;
  }

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // 비율 → 구간. 임계값은 일반적인 얼굴 비율 분포를 기준으로 잡은 경험값이며 오락용입니다.
  function bucketize(lm, w, h) {
    const P = (i) => ({ x: lm[i].x * w, y: lm[i].y * h });
    const faceW = dist(P(234), P(454));
    const faceH = dist(P(10), P(152));
    const jawW = dist(P(172), P(397));
    const eyeW = (dist(P(33), P(133)) + dist(P(263), P(362))) / 2;
    const eyeGap = dist(P(133), P(362)) / eyeW;
    const eyeOpen = (dist(P(159), P(145)) + dist(P(386), P(374))) / 2 / eyeW;
    const noseW = dist(P(129), P(358)) / dist(P(133), P(362));
    const mouthW = dist(P(61), P(291)) / faceW;
    const lipY = (P(13).y + P(14).y) / 2;
    const cornerY = (P(61).y + P(291).y) / 2;
    const tilt = (cornerY - lipY) / dist(P(61), P(291));

    const upper = P(9).y - P(10).y, middle = P(2).y - P(9).y, lower = P(152).y - P(2).y;
    const sum = upper + middle + lower;
    const t = [upper / sum, middle / sum, lower / sum];
    const maxT = Math.max(...t);
    const thirds = maxT - 1 / 3 < 0.04 ? 'even' : ['upper', 'middle', 'lower'][t.indexOf(maxT)];

    const ratio = faceH / faceW;
    const jawRatio = jawW / faceW;
    const yaw = (P(1).x - (P(234).x + P(454).x) / 2) / faceW;
    const roll = (Math.atan2(P(263).y - P(33).y, P(263).x - P(33).x) * 180) / Math.PI;

    return {
      metrics: { ratio, jawRatio, eyeGap, eyeOpen, noseW, mouthW, tilt, yaw, roll },
      buckets: {
        shape: ratio < 1.28 ? 'round' : ratio > 1.42 ? 'long' : 'oval',
        jaw: jawRatio > 0.8 ? 'angular' : jawRatio < 0.7 ? 'narrow' : 'soft',
        eyeGap: eyeGap > 1.2 ? 'wide' : eyeGap < 0.95 ? 'narrow' : 'mid',
        eyeSize: eyeOpen > 0.34 ? 'large' : eyeOpen < 0.24 ? 'slim' : 'mid',
        nose: noseW > 1.25 ? 'broad' : noseW < 1.0 ? 'slim' : 'mid',
        mouth: mouthW > 0.41 ? 'wide' : mouthW < 0.34 ? 'small' : 'mid',
        mouthTilt: tilt < -0.02 ? 'up' : tilt > 0.04 ? 'down' : 'flat',
        thirds,
      },
      warnings: [
        Math.abs(yaw) > 0.07 ? '얼굴이 한쪽으로 돌아가 있어요. 정면을 바라보고 다시 찍어 보세요.' : null,
        Math.abs(roll) > 8 ? '고개가 기울어져 있어요. 머리를 똑바로 세워 주세요.' : null,
      ].filter(Boolean),
    };
  }

  async function analyze(canvas) {
    const landmarker = await loadLandmarker();
    const res = landmarker.detect(canvas);
    if (!res.faceLandmarks || !res.faceLandmarks.length) {
      throw new Error('얼굴을 찾지 못했어요. 밝은 곳에서 정면을 바라보고 다시 시도해 주세요.');
    }
    return bucketize(res.faceLandmarks[0], canvas.width, canvas.height);
  }

  // <video> 프레임 또는 <img>/ImageBitmap을 캔버스에 그린다(긴 변 1024px로 축소).
  function drawToCanvas(source, canvas) {
    const sw = source.videoWidth || source.naturalWidth || source.width;
    const sh = source.videoHeight || source.naturalHeight || source.height;
    const scale = Math.min(1, 1024 / Math.max(sw, sh));
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  }

  function clearCanvas(canvas) {
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 1;
    canvas.height = 1;
  }

  root.Face = { startCamera, stopCamera, analyze, drawToCanvas, clearCanvas, bucketize };
})(typeof self !== 'undefined' ? self : this);
