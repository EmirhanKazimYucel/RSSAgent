import Parser from 'rss-parser';

const parser = new Parser();
const testUrl = 'https://theloadstar.com/feed/';

async function test() {
  try {
    console.log('Testing RSS parser with:', testUrl);
    const feed = await parser.parseURL(testUrl);
    console.log('Feed Title:', feed.title);
    console.log('Items found:', feed.items.length);
    if (feed.items.length > 0) {
      console.log('First item title:', feed.items[0].title);
    }
    console.log('SUCCESS: RSS parsing is working correctly.');
  } catch (err) {
    console.error('ERROR: RSS parsing failed:', err.message);
  }
}

test();
