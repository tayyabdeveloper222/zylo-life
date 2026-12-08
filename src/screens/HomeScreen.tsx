import React, { useState } from 'react';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ImageSourcePropType,
  ImageBackground,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../navigation/RootStack';
import HeroSlider from '../components/HeroSlider';
import Icon from '../components/Icon';
import { useCart } from '../cart/CartContext';

/* ------------------------------ Theme ------------------------------ */
const BG = '#ffffff';
// const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const GOLD_TINT = 'rgba(239, 186, 93, 0.22)';

/* ------------------------------ Data ------------------------------- */
const categories = [
  { id: '1', name: 'Outerwear', color: '#D9C7B5' },
  { id: '2', name: 'Knitwear', color: '#CFC8BE' },
  { id: '3', name: 'Dresses', color: '#B9B1A8' },
  { id: '4', name: 'Footwear', color: '#8C8782' },
];

type HomeItem = {
  id: string;
  name: string;
  price: string;
  color: string; // box colour, shown until/unless the image loads
  badge: string;
  image?: ImageSourcePropType;
};

const arrivals: (HomeItem & { note: string })[] = [
  {
    id: '1',
    name: 'Sculpted Wool Trench',
    note: 'Virgin Wool Blend',
    price: 'Rs. 490',
    color: '#C9C4BE',
    badge: 'NEW SEASON',
    image: require('../../assets/images/product.png'),
  },
  {
    id: '2',
    name: 'Cashmere Overcoat',
    note: 'Premium Cashmere',
    price: 'Rs. 280',
    color: '#D8CBBB',
    badge: '',
    image: require('../../assets/images/product.png'),
  },
  {
    id: '3',
    name: 'Merino Roll Neck',
    note: 'Extra-fine Merino',
    price: 'Rs. 190',
    color: '#BFB5A8',
    badge: '',
    image: require('../../assets/images/product.png'),
  },
];

const trending: (HomeItem & { material: string })[] = [
  {
    id: '1',
    name: 'Asymmetric Drape Dress',
    material: 'SILK SATIN',
    price: 'Rs. 360',
    color: '#C9C4BE',
    badge: '',
    image: require('../../assets/images/product.png'),
  },
  {
    id: '2',
    name: 'Architectural Tote',
    material: 'CALF LEATHER',
    price: 'Rs. 520',
    color: '#B8A58F',
    badge: 'BESTSELLER',
    image: require('../../assets/images/product.png'),
  },
];

/* ----------------------------- Photo box --------------------------- */
// A box that shows a photo when it has one, or just the colour when it does not.
function PhotoBox({
  image,
  color,
  radius,
  style,
  children,
}: {
  image?: ImageSourcePropType;
  color: string;
  radius: number;
  style: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  if (!image) {
    return <View style={[style, { backgroundColor: color }]}>{children}</View>;
  }
  return (
    <ImageBackground
      source={image}
      resizeMode="cover"
      style={[style, { backgroundColor: color }]}
      imageStyle={{ borderRadius: radius }}>
      {children}
    </ImageBackground>
  );
}

/* ----------------------------- Component --------------------------- */
export default function HomeScreen() {
  const [email, setEmail] = useState('');
  const [query, setQuery] = useState('');
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { count } = useCart();

  const openProduct = () => navigation.navigate('ProductDetail');
  // when we will have IDs:
  // const openProduct = (id: string) => navigation.navigate('ProductDetail', { productId: id });

  const goToTab = (screen: string) => navigation.navigate('Tabs', { screen } as never);

  const goToShop = (q?: string) =>
    navigation.navigate('Tabs', {
      screen: 'Shop',
      params: q ? { q } : undefined,
    } as never);

  const submitSearch = () => {
    const q = query.trim();
    if (q) goToShop(q);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>ZYLO LIFE</Text>
          <View style={styles.headerIcons}>
            <Pressable
              hitSlop={10}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Wishlist"
              onPress={() => goToTab('Wishlist')}>
              <Icon name="heart" size={22} color={INK} />
            </Pressable>
            <Pressable
              hitSlop={10}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Shopping bag"
              onPress={() => goToTab('Cart')}>
              <Icon name="shopping-bag" size={22} color={INK} />
              {count > 0 ? (
                <View style={styles.bagBadge}>
                  <Text style={styles.bagBadgeText}>{count}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              hitSlop={10}
              style={styles.avatar}
              accessibilityRole="button"
              accessibilityLabel="Profile"
              onPress={() => goToTab('Account')}>
              <Icon name="user" size={15} color={WHITE} />
            </Pressable>
          </View>
        </View>

        {/* Search bar */}
        <View style={styles.searchWrap}>
          <Icon name="search" size={18} color={MUTED} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search coats, knitwear, shoes..."
            placeholderTextColor={MUTED}
            returnKeyType="search"
            autoCorrect={false}
            onSubmitEditing={submitSearch}
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setQuery('')}>
              <Icon name="x" size={16} color={MUTED} />
            </Pressable>
          )}
        </View>

        {/* Greeting */}
        {/* <View style={styles.greetRow}>
          <View>
            <Text style={styles.kicker}>CURATED FOR YOU</Text>
            <Text style={styles.greeting}>Hello, Tayyab Ansari</Text>
          </View>
          <View style={styles.privePill}>
            <View style={styles.dot} />
            <Text style={styles.priveText}>Members' Lounge</Text>
          </View>
        </View> */}

        {/* Hero cards */}
        <HeroSlider onPressSlide={() => goToShop()} />

        {/* Curated categories */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Curated Categories</Text>
          <Pressable style={styles.linkRow} hitSlop={8} onPress={() => goToShop()}>
            <Text style={styles.sectionLink}>VIEW ALL</Text>
            <Icon name="chevron-right" size={12} color={MUTED} />
          </Pressable>
        </View>
        <View style={styles.catRow}>
          {categories.map(c => (
            <Pressable key={c.id} style={styles.catItem} onPress={() => goToShop(c.name)}>
              <View style={[styles.catBox, { backgroundColor: c.color }]} />
              <Text style={styles.catLabel}>{c.name}</Text>
            </Pressable>
          ))}
        </View>

        {/* New arrivals */}
        <Text style={styles.dropKicker}>SPRING DROP 01</Text>
        <View style={styles.sectionRowTight}>
          <Text style={styles.sectionTitle}>New Arrivals</Text>
          <Text style={styles.sectionLink}>3 of 18</Text>
        </View>
        <FlatList
          data={arrivals}
          keyExtractor={i => i.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.arrivalList}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={openProduct}>
              <PhotoBox image={item.image} color={item.color} radius={16} style={styles.cardImage}>
                {item.badge ? (
                  <View style={styles.badgeDark}>
                    <Text style={styles.badgeDarkText}>{item.badge}</Text>
                  </View>
                ) : null}
                <Pressable
                  hitSlop={8}
                  style={styles.heart}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${item.name} to wishlist`}
                  onPress={() => {}}>
                  <Icon name="heart" size={14} color={INK} />
                </Pressable>
              </PhotoBox>
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={styles.cardNote}>{item.note}</Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{item.price}</Text>
                <Pressable
                  hitSlop={8}
                  style={styles.plus}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${item.name} to bag`}
                  onPress={() => {}}>
                  <Icon name="plus" size={16} color={INK} />
                </Pressable>
              </View>
            </Pressable>
          )}
        />

        {/* Journal */}
        <View style={styles.journal}>
          <View style={styles.journalKickerRow}>
            <Icon name="book-open" size={12} color={INK} />
            <Text style={styles.journalKicker}>ATELIER JOURNAL</Text>
          </View>
          <Text style={styles.journalTitle}>Quiet Luxury, Loud{'\n'}Craftsmanship</Text>
          <Text style={styles.journalBody}>
            An intimate chronicle tracing zero-trace Italian wool spinning in
            Piedmont to custom selvedge looms in Okayama. True permanence over
            fleeting seasons.
          </Text>
          <Pressable style={styles.journalLinkRow} onPress={() => {}}>
            <Text style={styles.journalLink}>Read the Journal</Text>
            <Icon name="arrow-right" size={14} color={INK} />
          </Pressable>
        </View>

        {/* Trending now */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Trending Now</Text>
          <Text style={styles.sectionLink}>CURATED EDIT</Text>
        </View>
        <View style={styles.grid}>
          {trending.map(item => (
            <Pressable key={item.id} style={styles.gridCard} onPress={openProduct}>
              <PhotoBox image={item.image} color={item.color} radius={12} style={styles.gridImage}>
                {item.badge ? (
                  <View style={styles.badgeGold}>
                    <Text style={styles.badgeGoldText}>{item.badge}</Text>
                  </View>
                ) : null}
                <Pressable
                  hitSlop={8}
                  style={styles.heart}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${item.name} to wishlist`}
                  onPress={() => {}}>
                  <Icon name="heart" size={14} color={INK} />
                </Pressable>
              </PhotoBox>
              <Text style={styles.material}>{item.material}</Text>
              <Text style={styles.gridName}>{item.name}</Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{item.price}</Text>
                <Pressable
                  style={styles.addBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${item.name} to bag`}
                  onPress={() => {}}>
                  <Icon name="shopping-bag" size={11} color={INK} />
                  <Text style={styles.addText}>Add</Text>
                </Pressable>
              </View>
            </Pressable>
          ))}
        </View>

        {/* Wide product card */}
        <Pressable style={styles.wideCard} onPress={openProduct}>
          <View style={styles.wideImage} />
          <View style={styles.wideBody}>
            <Text style={styles.materialTop}>HAND-WELTED</Text>
            <Text style={styles.gridName}>Chunky Minimalist Loafers</Text>
            <Text style={styles.cardNote}>Vibram sole, brushed calfskin</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>$295</Text>
              <Pressable
                style={styles.bagBtn}
                accessibilityRole="button"
                accessibilityLabel="Add Chunky Minimalist Loafers to bag"
                onPress={() => {}}>
                <Text style={styles.bagBtnText}>Bag</Text>
                <Icon name="shopping-bag" size={11} color={WHITE} />
              </Pressable>
            </View>
          </View>
        </Pressable>

        {/* Join the society */}
        <View style={styles.society}>
          <View style={styles.societyIcon}>
            <Icon name="award" size={16} color={GOLD} />
          </View>
          <Text style={styles.societyTitle}>Join Zylo Atelier Society</Text>
          <Text style={styles.societyBody}>
            Receive 10% privilege on your first acquisition and private access to
            confidential capsule previews.
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your private email..."
            placeholderTextColor={MUTED}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <Pressable style={({ pressed }) => [styles.inviteBtn, pressed && styles.pressed]}>
            <Text style={styles.inviteText}>REQUEST INVITATION</Text>
          </Pressable>
          <Text style={styles.societyNote}>
            Discretion guaranteed. Unsubscribe at any time.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ------------------------------ Styles ----------------------------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { paddingBottom: 28 },
  pressed: { opacity: 0.7 },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  logo: { fontSize: 14, fontWeight: '800', letterSpacing: 3, color: INK },
  headerIcons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { marginLeft: 18 },
  bagBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bagBadgeText: { fontSize: 9, fontWeight: '800', color: WHITE },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 18,
  },

  /* Search */
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    color: INK,
    paddingVertical: 0,
  },

  /* Greeting */
  greetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 18,
  },
  kicker: { fontSize: 9, letterSpacing: 1.5, color: MUTED },
  greeting: { fontSize: 20, fontWeight: '700', color: INK, marginTop: 2 },
  privePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GOLD, marginRight: 6 },
  priveText: { fontSize: 8, letterSpacing: 1.2, color: INK },

  /* Sections */
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 22,
  },
  sectionRowTight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: INK },
  sectionLink: { fontSize: 9, letterSpacing: 1.2, color: MUTED },
  linkRow: { flexDirection: 'row', alignItems: 'center' },

  /* Categories */
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 12,
  },
  catItem: { alignItems: 'center', width: '22%' },
  catBox: { width: '100%', aspectRatio: 1, borderRadius: 12 },
  catLabel: { fontSize: 9, color: INK, marginTop: 6 },

  /* New arrivals */
  dropKicker: { fontSize: 9, letterSpacing: 1.5, color: GOLD, paddingHorizontal: 16, marginTop: 24 },
  arrivalList: { paddingHorizontal: 16, paddingTop: 12 },
  card: { width: 190, marginRight: 14 },
  cardImage: { height: 240, borderRadius: 16, padding: 10, overflow: 'hidden' },
  badgeDark: {
    alignSelf: 'flex-start',
    backgroundColor: INK,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  badgeDarkText: { fontSize: 8, letterSpacing: 1, color: WHITE },
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardName: { fontSize: 13, fontWeight: '700', color: INK, marginTop: 10 },
  cardNote: { fontSize: 10, color: MUTED, marginTop: 2 },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  price: { fontSize: 14, fontWeight: '800', color: INK },
  plus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Journal */
  journal: {
    marginHorizontal: 16,
    marginTop: 26,
    backgroundColor: GOLD_TINT,
    borderRadius: 18,
    padding: 16,
  },
  journalKickerRow: { flexDirection: 'row', alignItems: 'center' },
  journalKicker: { fontSize: 9, letterSpacing: 1.5, color: INK, marginLeft: 6 },
  journalTitle: { fontSize: 20, fontWeight: '800', color: INK, marginTop: 8 },
  journalBody: { fontSize: 11, lineHeight: 17, color: INK, opacity: 0.75, marginTop: 8 },
  journalLinkRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  journalLink: { fontSize: 11, fontWeight: '700', color: INK, marginRight: 6 },

  /* Trending grid */
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 12,
  },
  gridCard: { width: '48%', backgroundColor: WHITE, borderRadius: 16, padding: 8 },
  gridImage: { height: 190, borderRadius: 12, padding: 8, overflow: 'hidden' },
  badgeGold: {
    alignSelf: 'flex-start',
    backgroundColor: GOLD,
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  badgeGoldText: { fontSize: 8, letterSpacing: 1, fontWeight: '700', color: INK },
  material: { fontSize: 8, letterSpacing: 1.2, color: MUTED, marginTop: 10 },
  materialTop: { fontSize: 8, letterSpacing: 1.2, color: MUTED },
  gridName: { fontSize: 12, fontWeight: '700', color: INK, marginTop: 3 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BG,
    borderRadius: 12,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  addText: { fontSize: 10, color: INK, marginLeft: 5 },

  /* Wide card */
  wideCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: WHITE,
    borderRadius: 16,
    padding: 8,
  },
  wideImage: { width: 110, height: 96, borderRadius: 12, backgroundColor: '#3A3735' },
  wideBody: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  bagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INK,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  bagBtnText: { fontSize: 10, fontWeight: '700', color: WHITE, marginRight: 5 },

  /* Society */
  society: {
    marginHorizontal: 16,
    marginTop: 26,
    backgroundColor: INK,
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
  },
  societyIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  societyTitle: { fontSize: 16, fontWeight: '800', color: WHITE, marginTop: 10 },
  societyBody: {
    fontSize: 10,
    lineHeight: 15,
    color: '#D9D4CC',
    textAlign: 'center',
    marginTop: 8,
  },
  input: {
    alignSelf: 'stretch',
    backgroundColor: WHITE,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 12,
    color: INK,
    marginTop: 16,
  },
  inviteBtn: {
    alignSelf: 'stretch',
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  inviteText: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: INK },
  societyNote: { fontSize: 9, color: '#B8B2A8', marginTop: 12 },
});