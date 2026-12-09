import { _decorator, Color, Component, Label, Node, tween, UIOpacity, UITransform, Vec3 } from 'cc';

const { ccclass } = _decorator;

/**
 * 飘字：伤害 -x、提示等。挂到场景层后上浮淡出。
 */
@ccclass('FloatingText')
export class FloatingText extends Component {
    static spawnDamage(parent: Node, localPos: Vec3, amount: number): void {
        FloatingText.spawn(parent, localPos, `-${amount}`, new Color(255, 80, 80, 255), 28);
    }

    static spawn(
        parent: Node,
        localPos: Vec3,
        text: string,
        color: Color,
        fontSize = 24,
    ): void {
        const n = new Node('FloatText');
        n.layer = parent.layer;
        n.addComponent(UITransform).setContentSize(120, 40);
        const lab = n.addComponent(Label);
        lab.string = text;
        lab.fontSize = fontSize;
        lab.lineHeight = fontSize + 6;
        lab.color = color;
        const op = n.addComponent(UIOpacity);
        op.opacity = 255;
        n.setPosition(localPos.x, localPos.y + 20, 0);
        parent.addChild(n);
        n.addComponent(FloatingText);

        const end = new Vec3(localPos.x, localPos.y + 80, 0);
        tween(n)
            .to(0.7, { position: end })
            .start();
        tween(op)
            .delay(0.25)
            .to(0.45, { opacity: 0 })
            .call(() => {
                if (n.isValid) n.destroy();
            })
            .start();
    }
}
