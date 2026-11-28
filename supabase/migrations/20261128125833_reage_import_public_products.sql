-- Source: REAGE public catalog snapshot in public/content/products.json.
-- Stock and professional prices need to be set by the operator.
insert into public.reage_products(slug,product_code,name,category,summary,description,images,stock,status) values
  ('s1-cream', 'S1-CREAM', 'S1크림', '크림', '레아쥬 미세전류 테라피와 함께 사용하는 전문 크림입니다. 피부 컨디셔닝을 최적화하여 테라피 효과를 극대화합니다.', 'S1크림은 레아쥬 미세전류 테라피의 효과를 극대화하기 위해 특별히 설계된 전문 크림입니다. 피부의 전기 전도성을 높이고 테라피 중 영양 성분의 침투를 돕습니다. 일본 에스테틱 현장에서 20년간 검증된 성분 배합으로, 테라피 전·중·후 모든 단계에서 사용 가능합니다.

특징
테라피 전 피부 전도성 보조, 부드러운 슬라이딩, 홈케어와 샵케어 겸용

사용 방법
테라피 전: 세안 후 피부에 적당량을 도포하여 기기 슬라이딩이 원활하게 합니다.
테라피 중: 필요에 따라 추가 도포하여 건조함을 방지합니다.
테라피 후: 잔여 크림을 가볍게 흡수시켜 마무리합니다.

전성분
정제수, 글리세린, 나이아신아마이드, 히알루론산나트륨, 판테놀, 알란토인, 카보머, 트리에탄올아민, 페녹시에탄올, 에틸헥실글리세린

제조국
Japan', array['https://d2xsxph8kpxj0f.cloudfront.net/310519663306521822/AerFeijbfzRzRoaKj4KqTe/s1-cream_dde44c8f.png'], 0, 'active'),
  ('m2-cream', 'M2-CREAM', 'M2크림', '크림', '레아쥬 미세전류 테라피와 함께 사용하는 전문 크림입니다. 피부 컨디셔닝을 최적화하여 테라피 효과를 극대화합니다.', 'M2크림은 레아쥬 미세전류 테라피의 효과를 극대화하기 위해 특별히 설계된 전문 크림입니다. 피부의 전기 전도성을 높이고 테라피 중 영양 성분의 침투를 돕습니다. 일본 에스테틱 현장에서 20년간 검증된 성분 배합으로, 테라피 전·중·후 모든 단계에서 사용 가능합니다.

특징
테라피 전 피부 전도성 보조, 부드러운 슬라이딩, 홈케어와 샵케어 겸용

사용 방법
테라피 전: 세안 후 피부에 적당량을 도포하여 기기 슬라이딩이 원활하게 합니다.
테라피 중: 필요에 따라 추가 도포하여 건조함을 방지합니다.
테라피 후: 잔여 크림을 가볍게 흡수시켜 마무리합니다.

전성분
정제수, 글리세린, 나이아신아마이드, 히알루론산나트륨, 판테놀, 알란토인, 카보머, 트리에탄올아민, 페녹시에탄올, 에틸헥실글리세린

제조국
Japan', array['https://d2xsxph8kpxj0f.cloudfront.net/310519663306521822/AerFeijbfzRzRoaKj4KqTe/m2-cream_d7617098.png'], 0, 'active'),
  ('f3-cream', 'F3-CREAM', 'F3크림', '크림', '레아쥬 미세전류 테라피와 함께 사용하는 전문 크림입니다. 피부 컨디셔닝을 최적화하여 테라피 효과를 극대화합니다.', 'F3크림은 레아쥬 미세전류 테라피의 효과를 극대화하기 위해 특별히 설계된 전문 크림입니다. 피부의 전기 전도성을 높이고 테라피 중 영양 성분의 침투를 돕습니다. 일본 에스테틱 현장에서 20년간 검증된 성분 배합으로, 테라피 전·중·후 모든 단계에서 사용 가능합니다.

특징
테라피 전 피부 전도성 보조, 부드러운 슬라이딩, 홈케어와 샵케어 겸용

사용 방법
테라피 전: 세안 후 피부에 적당량을 도포하여 기기 슬라이딩이 원활하게 합니다.
테라피 중: 필요에 따라 추가 도포하여 건조함을 방지합니다.
테라피 후: 잔여 크림을 가볍게 흡수시켜 마무리합니다.

전성분
정제수, 글리세린, 나이아신아마이드, 히알루론산나트륨, 판테놀, 알란토인, 카보머, 트리에탄올아민, 페녹시에탄올, 에틸헥실글리세린

제조국
Japan', array['https://d2xsxph8kpxj0f.cloudfront.net/310519663306521822/AerFeijbfzRzRoaKj4KqTe/f3-cream_fd3b1431.png'], 0, 'active')
on conflict do nothing;

insert into public.reage_offers(slug,channel,price,visible) values
  ('s1-cream', 'general', 132000, true),
  ('m2-cream', 'general', 88000, true),
  ('f3-cream', 'general', 155000, true)
on conflict (slug, channel) do nothing;
