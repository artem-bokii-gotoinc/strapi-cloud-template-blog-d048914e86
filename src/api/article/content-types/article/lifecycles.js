'use strict';

const WPM = 225;

function stripMarkup(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~>#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function blockText(block) {
  switch (block?.__component) {
    case 'shared.rich-text':
      return block.body;
    case 'shared.quote':
      return [block.title, block.body].join(' ');
    case 'blocks.gift-block': {
      const ideas = (block.ideas || [])
        .map(i => [i.title, i.whyThis].join(' '))
        .join(' ');
      return [block.title, block.description, ideas].join(' ');
    }
    default:
      return '';
  }
}

function isRefOnly(block) {
  if (!block || !block.__component) return false;
  const keys = Object.keys(block).filter(
    k => k !== 'id' && k !== '__component' && k !== '__pivot'
  );
  return keys.length === 0;
}

async function resolveBlock(block) {
  if (!block?.__component) return null;
  if (!isRefOnly(block)) return block;
  const full = await strapi.db.query(block.__component).findOne({
    where: { id: block.id },
    populate: true,
  });
  return full ? { ...full, __component: block.__component } : null;
}

async function resolveBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];
  return Promise.all(blocks.map(resolveBlock));
}

async function calcReadTime(blocks) {
  const resolved = await resolveBlocks(blocks);
  const text = resolved.map(blockText).join(' ');
  const words = stripMarkup(text).split(' ').filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WPM));
}

module.exports = {
  async beforeCreate(event) {
    const { data } = event.params;
    if (Array.isArray(data?.blocks)) {
      data.readTime = await calcReadTime(data.blocks);
      strapi.log.info(`[readTime:beforeCreate] readTime=${data.readTime}`);
    }
  },
  async beforeUpdate(event) {
    const { data, where } = event.params;
    let blocks = data?.blocks;
    if (!Array.isArray(blocks) && where?.id) {
      const entry = await strapi.db.query('api::article.article').findOne({
        where: { id: where.id },
        populate: { blocks: { populate: true } },
      });
      blocks = entry?.blocks;
    }
    if (Array.isArray(blocks)) {
      data.readTime = await calcReadTime(blocks);
      strapi.log.info(`[readTime:beforeUpdate] readTime=${data.readTime}`);
    }
  },
};
