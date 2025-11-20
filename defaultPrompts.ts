
export const defaultPrompts = {
  baseInfo: `分析英文单词: "{{word}}"。请返回 JSON 格式，必须包含以下字段：word (单词), phonetic (美式 K.K. 音标，不带斜杠), definition_cn (中文释义), definition_en (英文定义), tags (标签数组)。`,
  
  mnemonic: `请为单词: "{{word}}" 提供一个最棒的记忆这个单词方法。请返回 JSON 格式，字段：best_mnemonic (记忆方法)。`,
  
  etymology: `请为单词: "{{word}}" 提供词缀词根和词源。请返回 JSON 格式，字段：etymology (数组，包含 root 和 meaning，meaning 请使用中文), origin_story (单词的由来，中文，不超过200个字符)。`,
  
  examples: `请为单词: "{{word}}" 提供3个贴近日常的例句。请返回 JSON 格式，字段：examples (数组，包含 en 和 cn)。`,
  
  relations: `请为单词: "{{word}}" 提供关联词。请返回 JSON 格式，字段：synonyms (字符串数组), confusing_words (数组，包含 word 和 distinction)，distinction 请使用中文， 不超过100个字符。`,
  
  recommendation: `生成一份包含指定个数（默认20个）的英语词汇的列表。主题或要求：{{topic}}。请返回 JSON 格式，字段：words (字符串数组)。`,
  
  chatSystem: `You are a friendly English vocabulary tutor. Explain in Chinese.`
};