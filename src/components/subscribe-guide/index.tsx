import { View, Text } from '@tarojs/components';

interface SubscribeGuideProps {
  open: boolean;
  title: string;
  content: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function SubscribeGuide({
  open,
  title,
  content,
  confirmText = '开启提醒',
  cancelText = '不用了',
  onConfirm,
  onCancel,
}: SubscribeGuideProps) {
  if (!open) return null;

  return (
    <View
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        zIndex: 999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <View
        style={{
          width: '320px',
          backgroundColor: '#fff',
          borderRadius: '16px',
          padding: '24px 20px 20px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
        }}
      >
        {/* 标题 */}
        <Text
          style={{
            display: 'block',
            textAlign: 'center',
            fontSize: '18px',
            fontWeight: '600',
            color: '#2D6A4F',
            marginBottom: '12px',
          }}
        >
          {title}
        </Text>

        {/* 内容 */}
        <Text
          style={{
            display: 'block',
            textAlign: 'center',
            fontSize: '14px',
            color: '#6D6D6D',
            lineHeight: '22px',
            marginBottom: '24px',
            whiteSpace: 'pre-line',
          }}
        >
          {content}
        </Text>

        {/* 按钮组 */}
        <View style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* 主按钮（绿色） */}
          <View
            onClick={onConfirm}
            style={{
              backgroundColor: '#059669',
              borderRadius: '12px',
              padding: '12px 0',
              textAlign: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: '15px', fontWeight: '500' }}>
              {confirmText}
            </Text>
          </View>

          {/* 次按钮（灰色） */}
          <View
            onClick={onCancel}
            style={{
              backgroundColor: '#F1F5F9',
              borderRadius: '12px',
              padding: '12px 0',
              textAlign: 'center',
            }}
          >
            <Text style={{ color: '#64748B', fontSize: '15px' }}>
              {cancelText}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
