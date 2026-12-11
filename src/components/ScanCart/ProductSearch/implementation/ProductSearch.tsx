import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { makeStyles, useColors } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { useProductSearchHandler } from './useProductSearchHandler';

type ProductSearchProps = {
  onCode: (code: string) => void;
};

/** Find a product by name or barcode and tap it into the cart — the way to sell without a camera. */
export function ProductSearch({ onCode }: ProductSearchProps) {
  const color = useColors();
  const styles = useStyles();
  const { query, setQuery, clear, hasQuery, results, emptyNote, addAsNew, submit } =
    useProductSearchHandler({ onCode });

  return (
    <View style={styles.wrap}>
      <View style={styles.search}>
        <View style={styles.searchDot} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={submit}
          placeholder="Search name or type a barcode"
          placeholderTextColor={color.textFaint}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Search products"
          style={styles.input}
        />
        {hasQuery ? (
          <Pressable onPress={clear} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8}>
            <Text style={styles.clear}>×</Text>
          </Pressable>
        ) : null}
      </View>

      {results.map((item) => (
        <Pressable
          key={item.id}
          onPress={item.add}
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name}`}
          style={styles.result}>
          <View style={styles.resultText}>
            <Text style={styles.resultName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.resultDetail}>{item.detail}</Text>
          </View>
          <Text style={styles.resultPrice}>{item.price}</Text>
        </Pressable>
      ))}

      {emptyNote ? <Text style={styles.empty}>{emptyNote}</Text> : null}
      {addAsNew ? (
        <Pressable onPress={addAsNew} accessibilityRole="button" style={styles.addNew}>
          <Text style={styles.addNewText}>Add as a new product</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  wrap: { paddingHorizontal: 14, paddingBottom: 8 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
  },
  searchDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.6,
    borderColor: color.textFaint,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontFamily: font.regular,
    fontSize: 13,
    color: color.text,
  },
  clear: { fontFamily: font.regular, fontSize: 18, color: color.textDim, paddingHorizontal: 4 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 12,
    marginTop: 6,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  resultText: { flex: 1, minWidth: 0 },
  resultName: { fontFamily: font.medium, fontSize: 13, color: color.text },
  resultDetail: { fontFamily: font.regular, fontSize: 11, color: color.textFaint, marginTop: 2 },
  resultPrice: { fontFamily: font.medium, fontSize: 13, color: color.accentPale },
  empty: { fontFamily: font.regular, fontSize: 12, color: color.textFaint, marginTop: 8 },
  addNew: {
    minHeight: 44,
    marginTop: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNewText: { fontFamily: font.medium, fontSize: 13, color: color.textBright },
}));
