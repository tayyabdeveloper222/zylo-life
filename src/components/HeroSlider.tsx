import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const GOLD = '#EFBA5D';
const WHITE = '#FFFFFF';

const SLIDE_MS = 3000; // time each slide stays on screen
const HEIGHT = 480;

type Slide = {
  id: string;
  tagline: string;
  kicker: string;
  title: string;
  sub: string;
  image?: ImageSourcePropType; // TODO: image URL (from the API or a local require)
  tint: string; // background colour used until you add an image
};

const SLIDES: Slide[] = [
  {
    id: 'essentials',
    tagline: 'Discover our new collection archive.',
    kicker: 'QUIET LUXURY',
    title: 'The Essentials\nCollection',
    sub: 'Refined silhouettes and tactile minimalism, made from the finest natural fabrics.',
    image: require('../../assets/images/fashion-card.png'),
    tint: '#3A332D',
  },
  {
    id: 'tailoring',
    tagline: 'Pieces cut to last, shaped by hand.',
    kicker: 'THE TAILORING EDIT',
    title: 'Sharp Lines,\nSoft Touch',
    sub: 'Structured coats and blazers designed to be worn for years, not just one season.',
    image: require('../../assets/images/fashion-card.png'),
    tint: '#2F3A38',
  },
  {
    id: 'knitwear',
    tagline: 'Soft textures for every day.',
    kicker: 'QUIET LUXURY',
    title: 'Warm Layers,\nCalm Colours',
    sub: 'Cashmere and wool knits in soft, neutral tones that go with everything.',
    image: require('../../assets/images/fashion-card.png'),
    tint: '#4A3F35',
  },
];

type Props = {
  onPressSlide?: (slideId: string) => void;
};

const SLIDE_COUNT = SLIDES.length;
// The first slide is repeated at the end so the last -> first change slides
// forward smoothly instead of rewinding.
const LOOP = [...SLIDES, SLIDES[0]];

function Dot({ active }: { active: boolean }) {
  const w = useRef(new Animated.Value(active ? 20 : 6)).current;
  useEffect(() => {
    Animated.timing(w, { toValue: active ? 20 : 6, duration: 300, useNativeDriver: false }).start();
  }, [active, w]);
  return <Animated.View style={[styles.dot, active && styles.dotOn, { width: w }]} />;
}

export default function HeroSlider({ onPressSlide }: Props) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pos = useRef(0); // position in LOOP (0..SLIDE_COUNT)
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  // Auto-advance every 3 seconds with a smooth slide.
  useEffect(() => {
    if (!width || paused) {
      return;
    }
    let jump: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      const next = pos.current + 1;
      pos.current = next;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next % SLIDE_COUNT);
      if (next === SLIDE_COUNT) {
        // After sliding onto the repeated first slide, jump back to the real one (unseen).
        jump = setTimeout(() => {
          pos.current = 0;
          scrollRef.current?.scrollTo({ x: 0, animated: false });
        }, 600);
      }
    }, SLIDE_MS);
    return () => {
      clearInterval(timer);
      if (jump) clearTimeout(jump);
    };
  }, [width, paused]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) {
      let p = Math.round(e.nativeEvent.contentOffset.x / width);
      if (p >= SLIDE_COUNT) {
        p = 0;
        scrollRef.current?.scrollTo({ x: 0, animated: false });
      }
      pos.current = p;
      setIndex(p);
    }
    setPaused(false);
  };

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setPaused(true)}
        onMomentumScrollEnd={onScrollEnd}
        scrollEventThrottle={16}>
        {LOOP.map((slide, i) => (
          <Pressable
            key={`${slide.id}-${i}`}
            onPress={() => onPressSlide?.(slide.id)}
            style={[styles.slide, { width, backgroundColor: slide.tint }]}>
            {slide.image ? (
              <Image
                source={slide.image}
                style={[styles.image, { width, height: HEIGHT }]}
                resizeMode="cover"
              />
            ) : null}
            <View style={styles.overlay} />
            <Text style={styles.tagline}>{slide.tagline}</Text>
            <View style={styles.content}>
              <View style={styles.kickerRow}>
                
              </View>
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.sub}>{slide.sub}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <Dot key={s.id} active={i === index} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 16,
    height: HEIGHT,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#3A332D',
  },
  slide: { height: HEIGHT, padding: 16, justifyContent: 'space-between' },
  tagline: { fontSize: 12, color: WHITE, width: '65%' },
  image: { position: 'absolute', top: 0, left: 0 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  content: { paddingBottom: 22 },
  kickerRow: { flexDirection: 'row', alignItems: 'center' },
  kickerLine: { width: 22, height: 1.5, backgroundColor: GOLD, marginRight: 8 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 2, color: GOLD },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: WHITE, marginTop: 10 },
  sub: { fontSize: 12, lineHeight: 18, color: 'rgba(255,255,255,0.8)', marginTop: 8, maxWidth: 280 },

  dots: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)', marginRight: 6 },
  dotOn: { backgroundColor: GOLD },
});