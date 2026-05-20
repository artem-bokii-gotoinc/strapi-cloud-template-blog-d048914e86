'use strict';

const { createStrapi, compileStrapi } = require('@strapi/strapi');

async function findOrCreate(uid, where, data) {
  const existing = await strapi.documents(uid).findFirst({ filters: where });
  if (existing) return existing;
  return strapi.documents(uid).create({ data, status: 'published' });
}

async function run() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';

  try {
    const category = await findOrCreate(
      'api::category.category',
      { slug: 'gift-guides' },
      {
        name: 'Gift Guides',
        slug: 'gift-guides',
        label: 'GIFT GUIDES',
        color: '#F5B82E',
        description: 'Curated gift guides',
      }
    );

    const tagNames = ['holidays', 'travel', 'experience'];
    const tags = [];
    for (const name of tagNames) {
      const t = await findOrCreate(
        'api::tag.tag',
        { slug: name },
        { name, slug: name }
      );
      tags.push(t.documentId);
    }

    const existing = await strapi
      .documents('api::article.article')
      .findFirst({ filters: { slug: 'best-travel-gifts-for-adventurous-people' } });

    if (existing) {
      console.log('Article already exist:', existing.documentId);
      return;
    }

    const article = await strapi.documents('api::article.article').create({
      status: 'published',
      data: {
        title: 'Best travel gifts for adventurous people',
        subtitle:
          'From smart travel accessories to experience-ready essentials for people who love exploring',
        slug: 'best-travel-gifts-for-adventurous-people',
        description: 'Travel gift guide for adventurous people',
        readTime: 5,
        postedAt: '2026-03-18T10:00:00.000Z',
        category: category.documentId,
        tags,
        blocks: [
          {
            __component: 'shared.rich-text',
            body:
              'Finding the perfect gift for someone who loves adventure can be challenging. Adventurous people often value experiences, practicality, and freedom more than traditional presents. The best travel gifts are the ones that make trips easier, more comfortable, or simply more memorable.\n\nWhether they enjoy weekend road trips, hiking in the mountains, city hopping across Europe, or planning long international journeys, the right travel accessory can quickly become an essential part of every adventure. In this guide, we’ve collected practical, stylish, and experience-focused travel gift ideas that adventurous people will genuinely appreciate and use regularly.',
          },
          {
            __component: 'shared.rich-text',
            body:
              '## Practical travel gifts that always work\n\nFrequent travelers often prefer gifts that solve real problems on the go. Lightweight, compact, and multifunctional products are especially valuable because they save space and improve comfort during trips. A practical travel gift can make airports less stressful, long journeys more relaxing, and outdoor adventures more enjoyable.',
          },
          {
            __component: 'blocks.gift-block',
            title: 'Eco-Conscious Travel Backpack',
            description: '',
            ideas: [
              {
                title: 'Eco-Conscious Travel Backpack',
                whyThis:
                  'Matches travel and eco-friendly interests, offering a stylish, durable, and sustainable way to carry essentials. Tech features like USB charging ports make it tech-savvy friendly.',
              },
            ],
          },
          {
            __component: 'blocks.gift-block',
            title: 'Smart Fitness Tracker',
            description: '',
            ideas: [
              {
                title: 'Smart Fitness Tracker',
                whyThis:
                  'They love sports and staying active, and a tech-savvy, eco-conscious person will appreciate features that track performance while being energy-efficient or using recyclable materials.',
              },
            ],
          },
          {
            __component: 'shared.rich-text',
            body:
              '## Personalized travel gifts with emotional value\n\nA personalized item shows effort. Engraved luggage tags, custom maps, or a scratch-off world map create lasting memories tied to every trip.',
          },
          {
            __component: 'shared.rich-text',
            body:
              '## Conclusion\n\nThe best travel gifts blend practicality with personality. Choose something that supports their style of adventure, and it will become part of every journey ahead.',
          },
        ],
      },
    });

    console.log('Article created:', article.documentId, article.slug);
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await app.destroy();
  }
}

run();
